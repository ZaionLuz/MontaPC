import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Quais dados o MontaPC usa, para quê e como pedir a exclusão (LGPD).",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto grid max-w-2xl gap-5 px-4 py-10">
      <h1 className="wide text-3xl font-bold">Privacidade</h1>
      <p className="text-muted">Resumo em linguagem simples, conforme a LGPD (Lei 13.709/2018).</p>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">O que guardamos</h2>
        <ul className="grid list-disc gap-1 pl-5">
          <li>
            <strong>Sem conta e sem cookies de rastreamento.</strong> O rascunho da sua build fica
            só no seu navegador (armazenamento local).
          </li>
          <li>
            <strong>Builds salvas:</strong> as peças escolhidas e, se você quiser, um nome. Qualquer
            pessoa com o link pode ver.
          </li>
          <li>
            <strong>Alertas de preço:</strong> seu e-mail, a peça e o valor desejado. Base legal:
            seu consentimento, dado ao marcar a caixa e confirmar pelo e-mail.
          </li>
          <li>
            <strong>Cliques para lojas:</strong> contamos qual oferta foi clicada e quando, sem IP
            nem identificação de quem clicou.
          </li>
          <li>
            <strong>Painel administrativo:</strong> um cookie de sessão só para a equipe.
          </li>
        </ul>
      </section>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">Com quem compartilhamos</h2>
        <p>
          Com ninguém para publicidade. O e-mail do alerta passa pelo serviço de envio de e-mails
          que usamos, só para entregar a mensagem. Ao clicar para uma loja, a política de
          privacidade dela passa a valer.
        </p>
      </section>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">Seus direitos</h2>
        <p>
          Você pode cancelar um alerta pelo link em qualquer e-mail que mandamos. Para acessar,
          corrigir ou apagar seus dados, escreva para o contato do encarregado indicado abaixo.
        </p>
        <p className="text-muted text-sm">
          Encarregado (DPO): {process.env.NEXT_PUBLIC_PRIVACY_CONTACT || "contato a definir"}.
        </p>
      </section>
    </article>
  );
}
