# CLAUDE.md - Lei e História

## O que é este projeto

Site educacional de fontes primárias da história do direito, traduzidas para o português e comentadas, com introdução crítica e glossário. O público são estudantes de Direito e de História: cada documento precisa sustentar uso em sala de aula.

- **URL:** https://leiehistoria.com.br
- **Autor:** Felipe Cittolin Abal, professor de Direito e História na Universidade de Passo Fundo (UPF)

## Limites de mudança

- Faça só o que foi pedido. Outro problema ou código morto antigo: liste no fim e não mexa.
- Trabalhe em branch separado e valide no Deploy Preview da Netlify. Merge e publicação só com o ok do Felipe.
- Cada correção ou adição de documento vai em commit próprio.
- Pergunte antes de remover arquivos, mudar dependências, alterar `types.ts`, a configuração do Tailwind (inline no `index.html`) ou os componentes estáveis: `Header.tsx`, `Footer.tsx`, `DocumentReader.tsx` e `CollectionHub.tsx`.
- Não reescreva introdução existente sem pedido expresso.

## Stack técnica

- React 19, TypeScript, Vite 6 e React Router DOM 7 (`BrowserRouter` no cliente, `StaticRouter` no pré-render; URLs limpas, sem `#`)
- Tailwind CSS via CDN, configurado inline no `index.html` (não usa PostCSS)
- Ícones: Lucide React
- Deploy: Netlify (`npm run build`, fixado em `netlify.toml`; saída em `dist/`)
- Sem backend: os dados são arquivos `.ts` estáticos

## Onde fica cada coisa

- `App.tsx`: rotas. `index.tsx`: hidrata o HTML pré-renderizado (`hydrateRoot`) ou renderiza do zero no `npm run dev`. `entry-server.tsx`: entrada do pré-render.
- `components/`, `pages/`, `utils/renderMarkdown.tsx`: interface.
- `seo/routes.ts`: fonte única de rotas. `scripts/`: sitemap, pré-render e verificação.
- `types.ts`: contrato de dados. Consulte-o antes de criar ou alterar um documento, em vez de supor campos.
- `data/documents.ts` e `data/collections.ts`: registro central do acervo.
- `data/<civilização ou obra>/`: documentos.

## Rotas

| Rota | Componente | Descrição |
|---|---|---|
| `/` | `Home` | Lista todas as coleções e documentos avulsos |
| `/document/:id` | `DocumentReader` | Leitura de um documento (sem Header) |
| `/colecao/:id` | `CollectionHub` | Hub de uma coleção com seus documentos filhos |
| `/sobre` | `About` | Página institucional |
| `/contato` | `Contact` | Página de contato |
| `*` | `NotFound` | Página 404 (também usada para id inexistente) |

## Pré-render e SEO

- **Fonte única de rotas:** `seo/routes.ts`, derivada de `data/documents.ts` e `data/collections.ts`. Ela alimenta o sitemap, o pré-render e o `<head>` no cliente. Documento ou coleção novo entra nos três automaticamente; não editar `public/sitemap.xml` à mão.
- **Build:** `npm run build` = gera o sitemap, `vite build` (cliente), `vite build --ssr entry-server.tsx` e `scripts/prerender.mjs`, que grava `dist/index.html`, `dist/<rota>.html` e `dist/404.html`.
- **Head por rota:** `<title>` no formato "<título> - Lei & História" (títulos repetidos recebem a coleção e o início do subtítulo), description, canonical sem barra final e og:*. O `index.html` tem os marcadores `<!--app-head-->` e `<!--app-html-->`; não removê-los.
- **Hidratação:** o cliente usa `hydrateRoot`. Nada que dependa do navegador ou da data atual pode ser calculado durante o render: usar `useEffect` (exemplo: a data de acesso no `Footer`).
- **Netlify:** não há regra `/* /index.html 200` em `public/_redirects`; endereço sem arquivo recebe `404.html` com status 404.
- **Verificação:** `npm run verify` (build + servidor local) ou `npm run verify -- <URL>` contra um site publicado. Deve terminar com todos os endereços do sitemap ok (N de N).

## Contrato de dados

- Um arquivo `.ts` por documento, para que um erro em um não corrompa os outros.
- Todo arquivo fica em subpasta de `data/`: por civilização quando há poucos documentos (`roma/`), por obra quando é grande (`corpus-iuris/`). Nunca solto na raiz de `data/`.
- Coleção nova tem um `collection.ts` que exporta o `DocumentCollection`.
- Fontes de trabalho (`.md`, `.docx`) ficam na subpasta da obra.
- `id` em kebab-case, igual ao nome do arquivo em documentos novos. Constante exportada em camelCase.
- Primeira seção: `{ id: 'context', title: 'Introdução', type: 'text' }`.
- Última seção: `{ id: 'fontes', title: 'Fontes e referências', type: 'text' }`.
- Glossário, quando houver, vem antes das fontes, em ordem alfabética, com `type: 'glossary'` e `glossaryEntries`. Nunca use `type: 'articles'` para glossário, porque o layout é outro.
- Em `articles`, `number` guarda só o número ou a sigla do dispositivo, na numeração original.
- `content` aceita markdown. Separe parágrafos com linha em branco. O primeiro parágrafo recebe capitular automática.
- `era` usa os valores que já existem no acervo: "Mesopotâmia", "Anatólia Antiga", "Egito Antigo", "Índia Antiga", "Grécia Antiga", "Roma", "Idade Média", "Idade Moderna", "Idade Contemporânea".

## Regras de escrita

Valem para o texto autoral: introdução, título, subtítulo, descrição, datas, glossário e mensagens de commit. **Não valem para o texto normativo traduzido**, que fica na melhor tradução possível e mantém a pontuação da fonte.

- Sem travessão e sem traço médio. Em títulos e intervalos de data, hífen simples: `Tábua I - Procedimento preliminar`, `c. 451-450 a.C.`
- Sem vírgula antes de "e".
- Citações em ABNT autor-data (NBR 10520:2023): (Hespanha, 2012, p. 45).
- Introdução de 4 a 8 parágrafos, em perspectiva histórico-crítica, em prosa corrida. Não apresente a fonte como precursora natural do direito moderno nem projete categorias atuais sobre ela.
- Evite marcas de texto de IA: "não apenas X, mas também Y", trios por hábito, adjetivos promocionais, "vale ressaltar" e fechos que resumem o que acabou de ser dito.

Documentos antigos ainda têm travessões e não têm a seção de fontes. Corrija isso só quando o documento for aberto por outro motivo, sem mutirão.

## Fidelidade da tradução

1. Traduza, não parafraseie. Nada de acréscimo, supressão ou suavização. Não harmonize contradição do original.
2. Lacuna do original: `[lacuna]`. Reconstrução aceita pela crítica textual fica entre colchetes.
3. Dispositivo perdido, de que só se conhece o assunto: `[Resumo editorial: ... O texto não sobreviveu.]`. Resumo nunca pode parecer tradução.
4. Termo técnico sem equivalente fica no original, em itálico, com tradução entre parênteses na primeira ocorrência. Também entra no glossário.
5. Transcrição em português antigo preserva a grafia original.

## Seção "Fontes e referências"

Obrigatória em documento novo, nesta ordem:

1. Edição ou repositório do texto-base, com referência ABNT completa e o link que está de fato no ar.
2. Língua do original.
3. Quem traduziu. Se a tradução for própria, diga isso e a partir de qual edição. Declare tradução feita sobre língua intermediária.
4. Bibliografia citada na introdução, em ordem alfabética.

Quando a proveniência não puder ser confirmada, diga isso. Nunca invente edição, tradutor ou página.

## Adicionar documento ou coleção

1. Crie o arquivo na subpasta certa, conforme o contrato de dados.
2. Registre em `data/documents.ts`. Documento sem registro não aparece no site. Esse é o erro mais comum.
3. Se fizer parte de coleção, preencha `parentCollectionId` no documento e acrescente o `id` em `childDocumentIds`. Coleção nova também entra em `data/collections.ts`.
4. Rode `npm run verify` uma vez no fim. Ele faz o build e testa todas as rotas.

`npx tsc --noEmit` acusa cerca de 240 erros antigos de tipagem. Não os corrija de passagem: confira apenas se a sua mudança não acrescentou novos.

## Design e identidade visual

- **Paleta:** fundo pergaminho `#FDFBF7` (paper), texto `#1A1A1A` (ink), destaque vinho `#8C2F39` (wine), dourado `#C59D5F` (gold)
- **Tipografia:** Playfair Display (títulos), Merriweather (corpo serifado), Source Sans 3 (UI/sans)
- **Tom:** editorial acadêmico, sóbrio, sem excessos visuais
- **Cards:** fundo branco, borda cinza, hover com sombra e borda wine
- **Artigos/dispositivos:** cards brancos com borda esquerda wine de 4px
- **Sidebar no DocumentReader:** índice sticky + ficha técnica (era, língua, nº dispositivos)
- **Seleção de texto:** fundo wine com texto branco
