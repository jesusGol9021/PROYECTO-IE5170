import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const managementRoles = [
  "ADMINISTRADOR",
  "DIRECCION",
  "SECRETARIA",
];

export async function GET(request: Request) {
  const current = await getCurrentUser();

  if (!current) {
    return NextResponse.json(
      { error: "No autenticado." },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() ?? "";

    const result = await query(
      `
      SELECT
        s.id,
        s.document_number,
        s.first_name,
        s.last_name,
        s.birth_date,
        s.gender,
        s.guardian_id,
        s.active,
        s.created_at,
        g.full_name AS guardian_name,
        g.phone AS guardian_phone
      FROM students s
      LEFT JOIN guardians g ON g.id = s.guardian_id
      WHERE
        $1 = ''
        OR s.document_number ILIKE '%' || $1 || '%'
        OR s.first_name ILIKE '%' || $1 || '%'
        OR s.last_name ILIKE '%' || $1 || '%'
      ORDER BY s.last_name, s.first_name
      `,
      [search]
    );

    return NextResponse.json({
      students: result.rows,
    });
  } catch (error) {
    console.error("[STUDENTS_GET]", error);

    return NextResponse.json(
      { error: "No se pudieron cargar los estudiantes." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const current = await getCurrentUser();

  if (!current || !managementRoles.includes(current.role)) {
    return NextResponse.json(
      { error: "No autorizado." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    const documentNumber =
      typeof body.document_number === "string"
        ? body.document_number.trim()
        : "";

    const firstName =
      typeof body.first_name === "string"
        ? body.first_name.trim()
        : "";

    const lastName =
      typeof body.last_name === "string"
        ? body.last_name.trim()
        : "";

    const birthDate =
      typeof body.birth_date === "string" && body.birth_date
        ? body.birth_date
        : null;

    const gender =
      typeof body.gender === "string" && body.gender
        ? body.gender
        : null;

    const guardianId =
      body.guardian_id !== null &&
      body.guardian_id !== undefined &&
      body.guardian_id !== ""
        ? Number(body.guardian_id)
        : null;

    if (!documentNumber || !firstName || !lastName) {
      return NextResponse.json(
        {
          error:
            "Documento, nombres y apellidos son obligatorios.",
        },
        { status: 400 }
      );
    }

    if (guardianId !== null && !Number.isInteger(guardianId)) {
      return NextResponse.json(
        { error: "El apoderado seleccionado no es válido." },
        { status: 400 }
      );
    }

    const exists = await query(
      "SELECT id FROM students WHERE document_number = $1",
      [documentNumber]
    );

    if (exists.rows.length > 0) {
      return NextResponse.json(
        { error: "Ya existe un estudiante con ese documento." },
        { status: 409 }
      );
    }

    if (guardianId !== null) {
      const guardian = await query(
        "SELECT id FROM guardians WHERE id = $1",
        [guardianId]
      );

      if (guardian.rows.length === 0) {
        return NextResponse.json(
          { error: "El apoderado seleccionado no existe." },
          { status: 400 }
        );
      }
    }

    const result = await query(
      `
      INSERT INTO students
        (
          document_number,
          first_name,
          last_name,
          birth_date,
          gender,
          guardian_id
        )
      VALUES
        ($1, $2, $3, $4, $5, $6)
      RETURNING
        id,
        document_number,
        first_name,
        last_name,
        birth_date,
        gender,
        guardian_id,
        active,
        created_at
      `,
      [
        documentNumber,
        firstName,
        lastName,
        birthDate,
        gender,
        guardianId,
      ]
    );

    const student = result.rows[0];

    await query(
      `
      INSERT INTO audit_logs
        (user_id, action, entity, entity_id, details)
      VALUES
        ($1, $2, $3, $4, $5)
      `,
      [
        current.id,
        "CREAR_ESTUDIANTE",
        "students",
        student.id,
        JSON.stringify({
          document_number: documentNumber,
          first_name: firstName,
          last_name: lastName,
        }),
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        student,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[STUDENTS_POST]", error);

    return NextResponse.json(
      { error: "No se pudo registrar el estudiante." },
      { status: 500 }
    );
  }
}