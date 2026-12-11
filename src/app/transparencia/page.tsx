import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Como o MontaPC ganha dinheiro",
  description: "Links de afiliado, ordem dos preços e de onde vêm os dados.",
};

export default function TransparencyPage() {
  return (
    <article className="mx-auto grid max-w-2xl gap-5 px-4 py-10">
      <h1 className="wide text-3xl font-bold">Como o MontaPC ganha dinheiro</h1>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">Links de afiliado</h2>
        <p>
          Quando você clica em &quot;Ir para a loja&quot; e compra, algumas lojas pagam uma comissão
          ao MontaPC. O preço para você é o mesmo. Esses links são marcados como patrocinados para
          os buscadores (<code>rel=&quot;sponsored&quot;</code>).
        </p>
      </section>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">A comissão não muda a ordem</h2>
        <p>
          As ofertas são ordenadas pelo preço à vista (PIX quando a loja oferece). A compra pronta
          escolhe lojas pelo total com frete. Ter ou não programa de afiliado não entra na conta.
        </p>
      </section>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">De onde vêm os preços</h2>
        <p>
          De APIs oficiais (como a do Mercado Livre), de feeds que as próprias lojas ou redes de
          afiliados disponibilizam e de planilhas enviadas pela equipe. Não fazemos raspagem
          agressiva: o robô respeita o robots.txt e espaça os acessos. Preços mudam rápido; sempre
          confira na loja. Ofertas marcadas como &quot;Demo&quot; são fictícias.
        </p>
      </section>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">Usados</h2>
        <p>
          Anúncios de usados são conferidos e cadastrados à mão. Não intermediamos a negociação e
          não ganhamos comissão sobre eles.
        </p>
      </section>
      <section className="grid gap-2">
        <h2 className="wide text-xl font-bold">Compatibilidade</h2>
        <p>
          As regras de compatibilidade usam as especificações dos fabricantes. Elas cobrem os casos
          comuns, mas não substituem conferir o manual da peça, principalmente versão de BIOS e
          medidas do gabinete.
        </p>
      </section>
    </article>
  );
}
