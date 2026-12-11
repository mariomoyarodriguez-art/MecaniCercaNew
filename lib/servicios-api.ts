import "server-only";
import { adminApp } from "@/lib/firebase-admin";

export function errorApi(mensaje: string, status: number) {
  return Response.json({ mensaje }, { status });
}

export async function autorizar(request: Request) {
  const token = request.headers
    .get("Authorization")
    ?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return errorApi("Falta el token.", 401);
  try {
    const { getAuth } = await import("firebase-admin/auth");
    const usuario = await getAuth(adminApp).verifyIdToken(token);
    if (usuario.admin !== true) {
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