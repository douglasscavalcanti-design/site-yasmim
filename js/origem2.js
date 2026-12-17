(function(){var K="ya_org",q=new URLSearchParams(location.search),sv="";try{sv=localStorage.getItem(K)||""}catch(e){}
function set(v){var s=document.getElementById("lorg"),ex=Array.prototype.filter.call(s.options,function(x){return x.text===v})[0];if(!ex){ex=document.createElement("option");ex.textContent=v;s.appendChild(ex)}s.value=ex.value}
function fim(v){try{localStorage.setItem(K,v)}catch(e){}document.getElementById("po").style.display="none"}
if(sv&&sv!=="x"&&!q.get("o"))set(sv);
Array.prototype.forEach.call(document.querySelectorAll("#po [data-o]"),function(b){b.onclick=function(){set(b.dataset.o);fim(b.dataset.o);window.ORG=b.dataset.o;track("org")}});
document.getElementById("pn").onclick=function(){fim("x")};
if(!sv&&!q.get("o")&&!q.get("ref"))setTimeout(function(){document.getElementById("po").style.display="block"},6000)})();
