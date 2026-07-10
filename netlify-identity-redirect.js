/* Cuando el fotógrafo acepta la invitación (o inicia sesión) desde la
   página de inicio, se le redirige automáticamente al panel /admin.
   Solo se activa durante ese flujo; no afecta a los visitantes normales. */
if (window.netlifyIdentity) {
  window.netlifyIdentity.on("init", function (user) {
    if (!user) {
      window.netlifyIdentity.on("login", function () {
        document.location.href = "/admin/";
      });
    }
  });
}
