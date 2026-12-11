# Catálogo: itens a conferir

As specs foram preenchidas com base em fichas técnicas conhecidas até meados de 2026.
Os itens abaixo têm pelo menos um campo com confiança menor. Confira no site/manual do fabricante
e corrija em `catalog/parts/*.ts` (os testes validam formato e coerência, não a verdade dos números).

## Placas-mãe (prioridade alta: alimentam o motor de compatibilidade)

Em todas: **slots M.2 (geração, SATA ou não, tamanhos) e compartilhamento com portas SATA** (`sataSharing`).
Hoje só a MSI MAG Z790 TOMAHAWK WIFI tem compartilhamento cadastrado (M2_3 em modo SATA desativa a SATA 7).

- Gigabyte A520M K V2: saídas de vídeo (HDMI + VGA?), velocidade máx. de RAM (5100 OC?).
- MSI B450M PRO-VDH MAX: RAM máx. (64 ou 128 GB).
- Gigabyte B550M AORUS ELITE: M2B_SB (PCIe 3.0 x2 ou x4?) e compartilhamento SATA.
- ASUS TUF Gaming B550M-PLUS WIFI II: compartilhamento SATA do M.2_2.
- MSI B550M PRO-VDH WIFI: M2_2 aceita SATA?
- Gigabyte B550I AORUS PRO AX: velocidade máx. de RAM, M2B_SB aceita SATA?
- ASRock A620M-HDV/M.2+: RAM máx., saídas de vídeo, segundo M.2 (Wi-Fi ou SSD?).
- Gigabyte B650M GAMING X AX: número de slots M.2.
- ASUS TUF Gaming B850-PLUS WIFI: slots M.2 e número de portas SATA.
- ASUS PRIME H610M-E D4: origem do M.2 (CPU ou chipset).
- MSI PRO B760M-E DDR4: Flash BIOS Button.
- ASUS TUF Gaming B760M-PLUS WIFI: M.2_2 aceita SATA?
- MSI MAG Z790 TOMAHAWK WIFI: slots M.2 e portas SATA.
- ASUS TUF Gaming B860M-PLUS WIFI: slots M.2 inteiros.

## CPUs

- Ryzen 5 5600GT: MPN.
- Core Ultra 5 225F: MPN e se vem com cooler na caixa.
- Ryzen 5 8600G: RAM máxima (256 GB?).

## Placas de vídeo (comprimento e largura variam por revisão)

- MSI RTX 5060 VENTUS 2X OC, Gigabyte RTX 5060 Ti WINDFORCE, ASUS Prime RTX 5070,
  MSI RTX 5070 Ti VENTUS 3X, Sapphire PULSE RX 9060 XT, Sapphire PULSE RX 9070 XT,
  ASRock Arc B580 Challenger: comprimento (mm), slots e fonte recomendada.

## Fontes

- Todas: contagem de conectores PCIe 6+2, 12V-2x6 e SATA.

## Gabinetes

- Lian Li LANCOOL 216, Montech AIR 903 MAX, NZXT H5 Flow: posições e tamanhos de radiador,
  baias e comprimento máx. da fonte.

## Coolers

- Thermalright (Assassin X 120 R SE, Peerless Assassin 120 SE), DeepCool LE520, CM 240L Core,
  Arctic LF III: o fabricante não publica TDP; ficou `null` (o motor não avisa TDP nesses casos).
- Suporte a LGA1851 assumido para todo cooler com montagem LGA1700 (mesma furação).

## Frete das lojas (catalog/stores.ts)

Valores de frete, mínimos de frete grátis (Amazon R$ 99, Mercado Livre R$ 79), CEPs de origem e
prazos são estimativas a partir das políticas públicas. Conferir antes de divulgar.

## Notebooks (catalog/parts/notebooks.ts)

Configurações mudam por lote e loja (RAM, SSD, GPU). Conferir em especial: memória soldada vs.
slot livre (IdeaPad Slim 3, Galaxy Book4, Vivobook 15), slots M.2 livres e bateria (Wh).
