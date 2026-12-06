-- SOLO PARA UNA INSTALACIÓN NUEVA O DE DESARROLLO.
-- Borra las tablas del sistema y vuelve a crearlas desde cero.
DROP TABLE IF EXISTS audit_logs, grades, periods, teachers, courses, enrollments, sections, students, guardians, sessions, users, academic_years CASCADE;
\i 001_schema.sql
