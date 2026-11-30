"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { erroNome, nomeValido, normalizarNome } from "../lib/nome";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { configurado, definirUsuario } from "../lib/supabase";
import Presenca, { corDoNome, iniciais } from "./Presenca";
import Vigia from "./Vigia";

// "Login" sem senha: a pessoa só diz quem é. Serve para mostrar quem está no site
// e em qual célula, e para gravar quem deu checkout / enviou ao histórico.
const UsuarioCtx = createContext({ email: "" });
export const useUsuario = () => useContext(UsuarioCtx);

const MENU = [
  { href: "/", rotulo: "Programação" },
  { href: "/frete", rotulo: "Frete / Saídas" },
  { href: "/retorno", rotulo: "Retorno" },
  { href: "/historico", rotulo: "Histórico" },
  { href: "/indicadores", rotulo: "Indicadores" },
  { href: "/agendadas", rotulo: "Notas agendadas" },
  { href: "/veiculos", rotulo: "Veículos" },
  { href: "/pessoas", rotulo: "Motoristas / Entregadores" },
  { href: "/log", rotulo: "Log" },
];

// Site de Transferências (separado, na Netlify). Pode trocar pela variável URL_TRANSFERENCIAS na Netlify.
const URL_TRANSFERENCIAS = process.env.NEXT_PUBLIC_URL_TRANSFERENCIAS || "https://reentregas-dellys.netlify.app";
const URL_DEVOLUCOES = process.env.NEXT_PUBLIC_URL_DEVOLUCOES || "https://devolucoes-dellys.netlify.app";

const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function Entrar({ aoEntrar, aviso }) {
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState(aviso || "");
  const recentes = ler("nomesRecentes", []).filter(nomeValido);

  function entrar(n) {
    const limpo = normalizarNome(n);
    const e = erroNome(limpo);
    if (e) { setErro(e); return; }
    gravar("nomesRecentes", [limpo, ...recentes.filter((x) => x !== limpo)].slice(0, 6));
    aoEntrar(limpo);
  }

  return (
    <div className="login">
      <form className="cartao login-cartao" onSubmit={(e) => { e.preventDefault(); entrar(nome); }}>
        <img src="/logo-dellys.png" alt="Delly's Food Service" className="logo-login" />
          <div className="marca grande"><span>Controle de Entregas</span></div>
        <label>Quem está usando?
          <input autoFocus placeholder="Digite seu nome" value={nome} onChange={(e) => { setNome(e.target.value.toUpperCase()); setErro(""); }} />
        </label>
        {erro && <div className="alerta erro login-erro">{erro}</div>}
        {recentes.length > 0 && (
          <div className="recentes">
            {recentes.map((r) => (
              <button type="button" key={r} className="recente" onClick={() => entrar(r)}>
                <span className="avatar" style={{ background: corDoNome(r) }}>{iniciais(r)}</span>{r}
              </button>
            ))}
          </div>
        )}
        <button className="btn primario" disabled={nome.trim().length < 3}>Entrar</button>
        <small className="sub">Sem senha — use <b>seu nome</b> (ex.: Maria Souza). Ele aparece para todos e fica registrado em cada alteração. Códigos, números e nomes como "teste" não são aceitos.</small>
      </form>
    </div>
  );
}

export default function Casca({ children }) {
  const caminho = usePathname();
  const [nome, setNome] = useState(undefined); // undefined = ainda lendo
  const [avisoNome, setAvisoNome] = useState("");
  const [menuAberto, setMenuAberto] = useState(false); // celular: menu ☰
  useEffect(() => { setMenuAberto(false); }, [caminho]);

  useEffect(() => {
    const salvo = ler("usuarioSite", "") || "";
    // quem entrou antes com um "nome" que não identifica ninguém (TESTE, código, número...) precisa entrar de novo
    if (salvo && !nomeValido(salvo)) {
      gravar("usuarioSite", "");
      setAvisoNome(`"${salvo}" não é aceito como nome. Entre de novo com seu nome.`);
      setNome("");
      return;
    }
    setNome(salvo);
  }, []);

  if (!configurado()) {
    return (
      <div className="login">
        <div className="cartao login-cartao">
          <img src="/logo-dellys.png" alt="Delly's Food Service" className="logo-login" />
          <div className="marca grande"><span>Controle de Entregas</span></div>
          <div className="alerta erro">
            Falta configurar o Supabase. Na Vercel, vá em <b>Settings → Environment Variables</b> e crie
            <code>SUPABASE_URL</code> e <code>SUPABASE_ANON_KEY</code>. Depois faça um novo deploy.
          </div>
        </div>
      </div>
    );
  }

  if (nome === undefined) return <div className="carregando-tela">Carregando…</div>;
  if (nome) definirUsuario(nome); // o banco registra este nome no log de alterações
  if (!nome) return <Entrar aviso={avisoNome} aoEntrar={(n) => { gravar("usuarioSite", n); setAvisoNome(""); setNome(n); }} />;

  function sair() {
    gravar("usuarioSite", "");
    setNome("");
  }

  return (
    <UsuarioCtx.Provider value={{ email: nome }}>
      <header className="topo nao-imprimir">
        <div className="marca"><img src="/logo-d.png" alt="" className="marca-img" />Delly's <span>Controle de Entregas · AM</span></div>
        <button className="menu-botao" onClick={() => setMenuAberto(!menuAberto)} aria-expanded={menuAberto} aria-label="Abrir o menu">
          <b>{MENU.find((m) => m.href === caminho)?.rotulo || "Menu"}</b><span aria-hidden="true">{menuAberto ? "✕" : "☰"}</span>
        </button>
        <nav className={menuAberto ? "aberto" : ""}>
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} className={caminho === m.href ? "ativo" : ""}>{m.rotulo}</Link>
          ))}
          <a href={URL_TRANSFERENCIAS} target="_blank" rel="noopener noreferrer" className="link-externo" title="Abrir o site de Transferências">
            Transferências ↗
          </a>
          <a href={URL_DEVOLUCOES} target="_blank" rel="noopener noreferrer" className="link-externo" title="Abrir o site de Devoluções">
            Devoluções ↗
          </a>
        </nav>
        <Presenca nome={nome} pagina={caminho} />
        <div className="usuario">
          <span className="avatar eu" style={{ background: corDoNome(nome) }} title={nome}>{iniciais(nome)}</span>
          <span className="nome-logado">{nome}</span>
          <button className="btn link" onClick={sair} title="Trocar de usuário">Sair</button>
        </div>
      </header>
      <Vigia />
      <main className="conteudo">{children}</main>
    </UsuarioCtx.Provider>
  );
}
