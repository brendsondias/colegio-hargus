/* Roda no <head> de todas as páginas, antes de desenhar a tela:
   redireciona links antigos #/rota, prepara a chegada pelo pincel azul (a página nasce coberta e segura as próprias animações até o pincel sair)
   e decide se a abertura do átomo toca (só na página inicial, uma vez por dia). */
(function(){
  var root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* links antigos (#/ensino-medio etc.) vão para o endereço novo */
  var old = window.location.hash.match(/^#\/([a-z0-9-]+)/);
  var map = {"escola": "/a-escola/", "material": "/material-didatico/", "infantil": "/educacao-infantil/", "fundamental-1": "/fundamental-1/", "fundamental-2": "/fundamental-2/", "medio": "/ensino-medio/", "matriculas": "/matriculas/", "contato": "/contato/", "familia": "/area-da-familia/", "home": "/"};
  if(old && map[old[1]]){ window.location.replace(map[old[1]]); return; }
  /* chegando de outra página do site pelo pincel azul: a tela já nasce coberta */
  var arrive = null;
  try{ arrive = sessionStorage.getItem("pe-scribble"); sessionStorage.removeItem("pe-scribble"); }catch(e){}
  if(arrive && Date.now() - Number(arrive) < 5000 && !reduced) root.classList.add("scribble-in", "scribble-hold");
  /* a abertura do átomo toca uma vez por dia, só na página inicial */
  var today = new Date().toDateString(), seen = null;
  try{ seen = localStorage.getItem("pe-intro"); }catch(e){}
  var isHome = /^\/(index\.html)?$/.test(window.location.pathname);
  if(isHome && !reduced && !root.classList.contains("scribble-in") && window.scrollY < 40 && seen !== today){
    root.classList.add("intro");
    try{ localStorage.setItem("pe-intro", today); }catch(e){}
  }
})();
