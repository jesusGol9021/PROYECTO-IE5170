"use client";
export default function LogoutButton(){
  async function logout(){ await fetch("/api/auth/logout",{method:"POST"}); window.location.href="/login"; }
  return <button className="btn btn-secondary" onClick={logout}>Cerrar sesión</button>;
}
