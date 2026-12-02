let estoqueCompleto = [];
let modoInternoAtivo = false;

// Formata valor numérico para moeda BRL
function formatarPreco(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Extrai Largura, Perfil e Aro da string de medida (ex: "205/55 R16")
function parseMedida(medidaStr) {
  const match = medidaStr.match(/(\d+)\/(\d+)\s*R(\d+(\.\d+)?)/i);
  if (match) {
    return {
      largura: match[1],
      perfil: match[2],
      aro: match[3]
    };
  }
  return { largura: null, perfil: null, aro: null };
}

// Preenche os filtros dinamicamente com base nos dados do JSON
function popularFiltros(pneus) {
  const keys = ['marca', 'largura', 'perfil', 'aro'];
  let candidatos = pneus.filter(p => Number(p.estoque) > 0);
  for (const key of keys) {
    const select = document.getElementById('select-' + key);
    const anterior = select.value;
    const valores = [...new Set(candidatos.map(p => key === 'marca' ? p.marca.trim() : parseMedida(p.medida)[key]).filter(Boolean))];
    valores.sort(key === 'marca' ? (a,b) => a.localeCompare(b,'pt-BR') : (a,b) => Number(a)-Number(b));
    select.replaceChildren(select.options[0].cloneNode(true));
    valores.forEach(v => select.add(new Option(v,v)));
    select.value = valores.includes(anterior) ? anterior : '';
    if (select.value) candidatos = candidatos.filter(p => (key === 'marca' ? p.marca.trim() : parseMedida(p.medida)[key]) === select.value);
  }
}

function renderizarEstoque(pneus) {
  const container = document.getElementById('grid-pneus');
  container.innerHTML = '';

  if (pneus.length === 0) {
    container.innerHTML = '<div class="status-msg">Nenhum pneu encontrado com os filtros selecionados.</div>';
    return;
  }

  const order=document.getElementById('sort').value;
  if(order!=='default') pneus=[...pneus].sort((a,b)=>order==='asc'?a.preco-b.preco:b.preco-a.preco);
  pneus.forEach(pneu => {
    const card = document.createElement('div');
    card.className = 'card';

    // Cálculos dos preços unitários de cada kit (Atacado por unidade)
    const precoUnitario = pneu.preco;
    const precoUnitario2Pneus = precoUnitario * 0.985; // 1,5% OFF na unidade
    const precoUnitario4Pneus = precoUnitario * 0.97;  // 3,0% OFF na unidade

    // Cálculos para o Modo Interno
    const precoCusto = pneu.preco * 0.8;
    const precoLucro = pneu.preco - precoCusto;

    const elementoValoresInternos = modoInternoAtivo 
      ? `
        <span class="stock-value">Estoque: ${pneu.estoque ?? 0} un.</span>
        <span class="cost-value">Custo: ${formatarPreco(precoCusto)}</span>
        <span class="profit-value">Lucro: ${formatarPreco(precoLucro)}</span>
      ` 
      : '';

    card.innerHTML = `
      <div class="card-img-wrapper">
        <span class="badge-marca">${pneu.marca}</span>
        <img class="card-img"
            src="${pneu.imagem}"
            alt="Pneu ${pneu.marca} ${pneu.modelo}"
            loading="lazy"
            onerror="
              const ext = ['.jpg','.webp','.png','.jfif','.jpeg'];
              const i = +(this.dataset.i || 0);
              if (i < ext.length) {
                this.dataset.i = i + 1;
                this.src = this.src.replace(/\.[^/.]+$/i, ext[i]);
              } else {
                this.onerror = null;
                this.src = 'imagens/generic.jpg';
              }
            ">
      </div>
      <div class="card-body">
        <h2 class="card-modelo">${pneu.modelo}</h2>
        <div>
          <span class="card-medida">${pneu.medida} ${pneu.indice || ''}</span>
        </div>
        <div class="card-footer">
          <div class="price-container">
            <span class="price-label">Valor por unidade</span>
            
            <!-- 1 Pneu -->
            <div class="price-row">
              <div class="icon-box">
                <img src="imagens/pneu-1.svg" alt="1 Pneu" class="tire-icon-img">
              </div>
              <span class="kit-label">1 pneu</span><span class="price-value">${formatarPreco(precoUnitario)}</span>
            </div>

            <!-- Kit 2 Pneus (Preço por unidade) -->
            <div class="price-row promo-row">
              <div class="icon-box">
                <img src="imagens/pneu-2.svg" alt="2 Pneus" class="tire-icon-img">
              </div>
              <span class="kit-label">2 pneus</span><span class="promo-price">${formatarPreco(precoUnitario2Pneus)}</span><small class="kit-total">Total ${formatarPreco(precoUnitario2Pneus*2)}</small>
            </div>

            <!-- Kit 4 Pneus (Preço por unidade) -->
            <div class="price-row promo-row">
              <div class="icon-box">
                <img src="imagens/pneu-4.svg" alt="4 Pneus" class="tire-icon-img">
              </div>
              <span class="kit-label">4 pneus</span><span class="promo-price">${formatarPreco(precoUnitario4Pneus)}</span><small class="kit-total">Total ${formatarPreco(precoUnitario4Pneus*4)} · Economize ${formatarPreco((precoUnitario-precoUnitario4Pneus)*4)}</small>
            </div>

            ${elementoValoresInternos}
          </div>
          <button class="btn-detalhes"
              onclick="comprarWhatsapp('${pneu.marca}', '${pneu.modelo}', '${pneu.medida}')">
              Comprar pelo WhatsApp
          </button>
        </div>
      </div>
    `;

    const btn=card.querySelector('.btn-detalhes');btn.removeAttribute('onclick');
    const qty=document.createElement('select');qty.className='qty';qty.setAttribute('aria-label','Quantidade de pneus');[1,2,4].forEach(n=>qty.add(new Option(n+' '+(n===1?'pneu':'pneus'),n)));btn.before(qty);btn.addEventListener('click',()=>comprarWhatsapp(pneu.marca,pneu.modelo,pneu.medida,qty.value));
    container.appendChild(card);
  });
}

// Aplica todos os filtros selecionados em conjunto
function aplicarFiltros() {
  popularFiltros(estoqueCompleto);
  const marcaSel = document.getElementById('select-marca').value;
  const larguraSel = document.getElementById('select-largura').value;
  const perfilSel = document.getElementById('select-perfil').value;
  const aroSel = document.getElementById('select-aro').value;

  const pneusFiltrados = estoqueCompleto.filter(pneu => {
    const { largura, perfil, aro } = parseMedida(pneu.medida);

    const bateuMarca = !marcaSel || pneu.marca.trim() === marcaSel;
    const bateuLargura = !larguraSel || largura === larguraSel;
    const bateuPerfil = !perfilSel || perfil === perfilSel;
    const bateuAro = !aroSel || aro === aroSel;

    return (modoInternoAtivo || Number(pneu.estoque) > 0) && bateuMarca && bateuLargura && bateuPerfil && bateuAro;
  });

  renderizarEstoque(pneusFiltrados);
}

// Reseta todos os filtros
function limparFiltros() {
  document.getElementById('select-marca').value = '';
  document.getElementById('select-largura').value = '';
  document.getElementById('select-perfil').value = '';
  document.getElementById('select-aro').value = '';
  aplicarFiltros();
}

// Alterna o estado do modo interno
function alternarModoInterno(ativo) {
  modoInternoAtivo = ativo;

  const btnCadeado = document.getElementById('btn-cadeado');
  const badgeModoInterno = document.getElementById('badge-modo-interno');

  if (modoInternoAtivo) {
    btnCadeado.textContent = '🔓';
    btnCadeado.title = 'Sair do Modo Interno';
    badgeModoInterno.classList.remove('hidden');
  } else {
    btnCadeado.textContent = '🔒';
    btnCadeado.title = 'Acesso Interno';
    badgeModoInterno.classList.add('hidden');
  }

  aplicarFiltros();
}

// Alternar visualização da senha
function toggleMostrarSenha() {
  const inputSenha = document.getElementById('input-senha');
  const btnToggle = document.getElementById('btn-toggle-senha');
  const iconEyeOpen = document.getElementById('icon-eye-open');
  const iconEyeClosed = document.getElementById('icon-eye-closed');

  if (inputSenha.type === 'password') {
    inputSenha.type = 'text';
    if (iconEyeOpen) iconEyeOpen.classList.add('hidden');
    if (iconEyeClosed) iconEyeClosed.classList.remove('hidden');
    if (btnToggle) btnToggle.title = 'Ocultar senha';
  } else {
    inputSenha.type = 'password';
    if (iconEyeOpen) iconEyeOpen.classList.remove('hidden');
    if (iconEyeClosed) iconEyeClosed.classList.add('hidden');
    if (btnToggle) btnToggle.title = 'Mostrar senha';
  }
}

// Gerenciamento do Modal de Senha
function abrirModal() {
  const modal = document.getElementById('modal-senha');
  const inputSenha = document.getElementById('input-senha');
  const msgErro = document.getElementById('msg-erro-senha');

  inputSenha.value = '';
  msgErro.classList.add('hidden');
  modal.classList.remove('hidden');
  inputSenha.focus();
}

function fecharModal() {
  const inputSenha = document.getElementById('input-senha');
  const iconEyeOpen = document.getElementById('icon-eye-open');
  const iconEyeClosed = document.getElementById('icon-eye-closed');
  const btnToggle = document.getElementById('btn-toggle-senha');

  // Reseta para o estado inicial oculta ao fechar o modal
  inputSenha.type = 'password';
  if (iconEyeOpen && iconEyeClosed) {
    iconEyeOpen.classList.remove('hidden');
    iconEyeClosed.classList.add('hidden');
  }
  if (btnToggle) {
    btnToggle.title = 'Mostrar senha';
  }

  document.getElementById('modal-senha').classList.add('hidden');
}

async function verificarSenha(event) {
  event.preventDefault();
  const senhaDigitada = document.getElementById('input-senha').value;
  const msgErro = document.getElementById('msg-erro-senha');

  try {
    const resposta = await fetch('senha.json');
    if (!resposta.ok) throw new Error('Não foi possível verificar a senha.');

    const dados = await resposta.json();

    if (dados.senha && senhaDigitada === dados.senha) {
      fecharModal();
      alternarModoInterno(true);
    } else {
      msgErro.classList.remove('hidden');
    }
  } catch (erro) {
    console.error('Erro ao verificar senha:', erro);
    alert('Erro ao carregar o arquivo de verificação de senha.');
  }
}

// Carrega o JSON de Estoque
async function carregarEstoque() {
  const container = document.getElementById('grid-pneus');

  try {
    const resposta = await fetch('dados.json');
    
    if (!resposta.ok) {
      throw new Error('Não foi possível carregar o arquivo JSON.');
    }

    estoqueCompleto = await resposta.json();
    
    popularFiltros(estoqueCompleto);
    montarMarcas(estoqueCompleto);
    aplicarFiltros();

    // Event Listeners nos Filtros
    document.getElementById('select-marca').addEventListener('change', aplicarFiltros);
    document.getElementById('select-largura').addEventListener('change', aplicarFiltros);
    document.getElementById('select-perfil').addEventListener('change', aplicarFiltros);
    document.getElementById('select-aro').addEventListener('change', aplicarFiltros);
    document.getElementById('btn-reset').addEventListener('click', limparFiltros);

  } catch (erro) {
    console.error('Erro ao buscar dados:', erro);
    container.innerHTML = `
      <div class="status-msg">
        <p>Ocorreu um erro ao carregar o estoque.</p>
        <small style="color: #ef4444;">Certifique-se de estar rodando a página em um servidor local (ex: Live Server).</small>
      </div>
    `;
  }
}

function comprarWhatsapp(marca, modelo, medida, quantidade=1) {
  const numero = '5547999924952';

  const mensagem =
`Olá! Tenho interesse no seguinte pneu:

Marca: ${marca}
Modelo: ${modelo}
Medida: ${medida}\nQuantidade: ${quantidade}`;

  window.open(
    `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`,
    '_blank'
  );
}

// Inicialização e Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  carregarEstoque();

  const btnCadeado = document.getElementById('btn-cadeado');
  const btnFecharModal = document.getElementById('btn-fechar-modal');
  const formSenha = document.getElementById('form-senha');
  const btnTopo = document.getElementById('btn-topo');
  const btnToggleSenha = document.getElementById('btn-toggle-senha');

  // Alternar Modo Interno / Modal
  btnCadeado.addEventListener('click', () => {
    if (modoInternoAtivo) {
      alternarModoInterno(false);
    } else {
      abrirModal();
    }
  });

  btnFecharModal.addEventListener('click', fecharModal);
  formSenha.addEventListener('submit', verificarSenha);

  if (btnToggleSenha) {
    btnToggleSenha.addEventListener('click', toggleMostrarSenha);
  }

  // Exibir o botão após rolar a página, inclusive ao restaurar a posição.
  const atualizarTopo = () => btnTopo.classList.toggle('hidden', window.scrollY < 250);
  window.addEventListener('scroll', atualizarTopo, {passive:true});
  atualizarTopo();
  btnTopo.addEventListener('click', () => window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
});const keysHero=['largura','perfil','aro'];let offsetWheel=0;function rotateWheel(){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.getElementById('wheel').style.transform=`rotate(${scrollY*.23+offsetWheel}deg)`;}const oldRender=renderizarEstoque;renderizarEstoque=function(pneus){oldRender(pneus);document.getElementById('count').textContent=`Ver ${pneus.length} pneus`;keysHero.forEach(k=>{const h=document.getElementById('hero-'+k),s=document.getElementById('select-'+k);{h.replaceChildren(new Option(k==='largura'?'XXX':'XX',''));Array.from(s.options).slice(1).forEach(o=>h.add(new Option(o.text,o.value)));}h.value=s.value;});};document.addEventListener('DOMContentLoaded',()=>{keysHero.forEach(k=>document.getElementById('hero-'+k).addEventListener('change',e=>{document.getElementById('select-'+k).value=e.target.value;offsetWheel+=65;rotateWheel();aplicarFiltros();}));window.addEventListener('scroll',rotateWheel,{passive:true});});

function montarMarcas(pneus){const track=document.getElementById('brand-track');const marcas=[...new Set(pneus.map(p=>p.marca.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));track.replaceChildren();for(let i=0;i<2;i++){const group=document.createElement('div');group.className='brand-group';if(i)group.setAttribute('aria-hidden','true');marcas.forEach(m=>{const span=document.createElement('span');span.textContent=m;group.append(span);});track.append(group);}track.style.animationDuration=`${Math.max(25,marcas.length*2.4)}s`; }

const renderPremium=renderizarEstoque;renderizarEstoque=function(pneus){renderPremium(pneus);const vals=keysHero.map(k=>document.getElementById('hero-'+k).value);document.getElementById('wheel-measure').textContent=vals.some(Boolean)?`${vals[0]||'___'}/${vals[1]||'__'} R${vals[2]||'__'}`:'XXX/XX RXX';document.querySelectorAll('.card').forEach((c,i)=>{if(i<12)c.style.animationDelay=`${i*22}ms`;else c.style.animation='none';});};
document.addEventListener('DOMContentLoaded',()=>{const menu=document.getElementById('menu-mobile'),nav=document.getElementById('nav-main');menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}));keysHero.forEach(k=>document.getElementById('select-'+k).addEventListener('change',()=>{offsetWheel+=65;rotateWheel();}));document.addEventListener('keydown',e=>{if(e.key==='Escape'){fecharModal();nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}});});

document.addEventListener('DOMContentLoaded',()=>{const d=document.getElementById('medidas');document.querySelectorAll('a[href="#medidas"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();d.showModal();}));d.querySelector('button').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close()});document.getElementById('sort').addEventListener('change',aplicarFiltros);});
const renderV6=renderizarEstoque;renderizarEstoque=function(pneus){renderV6(pneus);document.getElementById('results-count').textContent=`${pneus.length} opções encontradas`;};
