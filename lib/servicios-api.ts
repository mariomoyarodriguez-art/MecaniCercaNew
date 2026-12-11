import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

export function errorApi(mensaje: string, status: number) {
  return Response.json({ mensaje }, { status });
}

export async function autorizar(request: Request) {
  const token = request.headers
    .get("Authorization")
    ?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return errorApi("Falta el token.", 401);

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (!projectId) {
    console.error("Falta FIREBASE_PROJECT_ID o NEXT_PUBLIC_FIREBASE_PROJECT_ID.");
    return errorApi("Error de configuracion del servidor.", 500);
  }

  try {
    const { payload } = await jwtVerify(token, GOOGLE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    if (!payload.sub || typeof payload.sub !== "string") {
      return errorApi("Token invalido o vencido.", 401);
    }

    if (payload.admin !== true) {
      return errorApi("Permiso insuficiente.", 403);
    }

    return null;
  } catch (err) {
    console.error("Error al verificar token:", err);
    return errorApi("Token invalido o vencido.", 401);
  }
}

export async function leerDatos(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return null;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }
  const { nombre, categoria, ubicacion, telefono, tarifaBase } = body as Record<
    string,
    unknown
  >;

  if (
    typeof nombre !== "string" ||
    !nombre.trim() ||
    typeof categoria !== "string" ||
    !categoria.trim() ||
    typeof ubicacion !== "string" ||
    !ubicacion.trim() ||
    typeof telefono !== "string" ||
    !telefono.trim() ||
    typeof tarifaBase !== "number" ||
    !Number.isFinite(tarifaBase) ||
    tarifaBase < 0
  ) {
    return null;
  }

  return {
    nombre: nombre.trim(),
    categoria: categoria.trim(),
    ubicacion: ubicacion.trim(),
    telefono: telefono.trim(),
    tarifaBase,
  };
}