(function () {
  var a = String(new Date().getFullYear());
  [].forEach.call(document.querySelectorAll(".ano"), function (e) {
    e.textContent = a;
  });
})();
