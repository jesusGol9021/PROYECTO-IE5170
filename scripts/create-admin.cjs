const { Client } = require("pg");
const bcrypt = require("bcryptjs");
require("dotenv").config({ path: ".env.local" });
const email = process.env.ADMIN_EMAIL || "admin@ie5170.edu.pe";
const fullName = process.env.ADMIN_NAME || "Administrador IE 5170";
const password = process.env.ADMIN_PASSWORD || "Admin5170!2026";
(async()=>{
  if(!process.env.DATABASE_URL){ console.error("Falta DATABASE_URL en .env.local"); process.exit(1); }
  const client=new Client({connectionString:process.env.DATABASE_URL});
  try{
    await client.connect();
    const hash=await bcrypt.hash(password,12);
    const r=await client.query(`INSERT INTO users(email,password_hash,full_name,role,active) VALUES($1,$2,$3,'ADMINISTRADOR',TRUE) ON CONFLICT(email) DO UPDATE SET password_hash=EXCLUDED.password_hash, full_name=EXCLUDED.full_name, role='ADMINISTRADOR', active=TRUE RETURNING id,email,full_name,role`,[email,hash,fullName]);
    console.log("Administrador listo:"); console.log(`Correo: ${r.rows[0].email}`); console.log(`Contraseña: ${password}`); console.log("La contraseña se guarda con bcrypt, no en texto plano.");
  }catch(e){console.error("No se pudo crear el administrador:",e.message);process.exitCode=1;}finally{await client.end();}
})();
