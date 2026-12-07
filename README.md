# Bolão TGA Vaca Amarela

O bolão do grupo pro The Game Awards 2026, com cara de menu de PS1 num monitor CRT. Cada pessoa marca, em cada categoria, o **palpite** (quem vai levar) e a **torcida** (quem queria que levasse), ou pula a categoria. Depois da premiação, a organização marca os vencedores e libera o ranking pra todo mundo.

- **Votantes:** entram com uma senha geral, escolhem um apelido e votam. O voto fica preso ao aparelho (cookie) e dá pra editar até a votação fechar.
- **Organização:** acessa `/admin`, entra com a senha de admin e vê quem votou, as curiosidades e os votos por categoria, marcar vencedores, encerrar a votação e liberar os resultados.
- **Meu Jogo do Ano:** etapa extra no fim da cédula, fora da competição e pulável. Cada um escreve o jogo que mais marcou o ano (nome, desenvolvedora e imagem por link ou foto do aparelho). Nomes iguais, sem contar acento e pontuação, viram o mesmo jogo; em `/admin/meu-jogo-do-ano` dá pra juntar os escritos diferente e corrigir nome e imagem. Aparece nos resultados, no painel e num slide da cerimônia.
- **Vaca Amarela Awards:** pelo painel, a organização abre uma cerimônia em tela cheia (`/admin/vaca-amarela-awards`). Os votantes são o comitê: em cada categoria leva quem teve mais torcida, e o palpite desempata. Use → ou espaço pra avançar, ← pra voltar e F pra tela cheia. O Jogo do Ano fica por último.

A vaca amarela de megafone é um modelo low-poly feito em código com three.js (`src/lib/psx-cow.ts`), renderizado em baixa resolução com vértices tremidos, textura afim e cor reduzida com pontilhado, como no PS1.

Stack: Next.js 16 + Postgres (Supabase) + Vercel. As tabelas são criadas sozinhas no primeiro acesso.

## Variáveis de ambiente

| Variável | O que é |
| --- | --- |
| `VOTE_PASSWORD` | Senha que você manda pra galera. Trocar a senha desloga todo mundo (os votos continuam salvos). |
| `ADMIN_PASSWORD` | Senha do painel em `/admin`. Use algo longo e aleatório: `openssl rand -hex 16`. Trocar a senha desloga o painel e todos os votantes (os votos continuam salvos). |
| `POSTGRES_URL` ou `DATABASE_URL` | String de conexão do Postgres. A integração Supabase da Vercel cria `POSTGRES_URL` sozinha. |

## Rodar local

Precisa de um Postgres rodando. Crie o `.env.local`:

```
DATABASE_URL=postgres://localhost:5432/tga_bolao
VOTE_PASSWORD=uma-senha
ADMIN_PASSWORD=outra-senha
```

```bash
pnpm install
```

```bash
pnpm dev
```

Testes das estatísticas:

```bash
pnpm test
```

## Publicar (uns 10 minutos)

1. **Criar o projeto na Vercel.** Dentro desta pasta, rode o comando abaixo. Ele pede login no navegador; depois aceite as opções padrão.

   ```bash
   npx vercel
   ```

2. **Criar o banco.** No painel da Vercel, abra o projeto, vá em **Storage → Create Database → Supabase** (plano grátis) e conecte ao projeto. A Vercel adiciona `POSTGRES_URL` e as outras variáveis do banco sozinha.

   Sem a integração: crie um projeto em supabase.com, clique em **Connect**, copie a URI do **Transaction pooler** (porta 6543), troque `[YOUR-PASSWORD]` pela senha do banco e salve como `DATABASE_URL` na Vercel.

3. **Senhas.** Em **Settings → Environment Variables**, adicione `VOTE_PASSWORD` e `ADMIN_PASSWORD` (ambiente Production).

4. **Publicar de verdade.** As variáveis só valem a partir do próximo deploy:

   ```bash
   npx vercel --prod
   ```

5. **Mandar pra galera:** o link do site + a senha. O painel fica em `https://<seu-site>/admin`, com a senha de admin.

## Na noite da premiação

1. Quando a transmissão começar, clique em **Encerrar votação** no admin.
2. No painel, abra o **modo ao vivo** (`/admin/ao-vivo`). A cada categoria anunciada, toque na capa de quem ganhou: aparece na hora quem acertou, quem errou (e em quem apostou) e o ranking atualizado. "Próxima sem vencedor" pula pra próxima categoria pendente.
3. No fim, clique em **Liberar resultado**. Quem abrir o site vê o ranking, as curiosidades e quem votou em quem.
4. Compartilhe a tela e clique em **Abrir cerimônia** pra apresentar o Vaca Amarela Awards.

## Editar indicados

Os indicados ficam em `src/data/catalog.json`. As capas em `public/covers/` são versões em baixa resolução e paleta reduzida (estilo PS1); as originais estão em `assets/covers-original/`. Os `id` dos indicados ficam gravados nos votos: dá pra corrigir nomes e imagens à vontade, mas não troque o `id` de quem já pode ter recebido voto.

**Players' Voice:** quando este app foi feito (7/12), os 5 finalistas ainda não tinham saído, então a categoria lista os 10 jogos da 2ª fase. Quando a lista final sair, apague do JSON os eliminados e publique de novo.

Fonte dos indicados: página da Wikipedia "The Game Awards 2026" (que cita Variety, Polygon e IGN), conferida categoria por categoria com a lista completa da Dexerto.

## Limites conhecidos

- A trava de "um voto por aparelho" usa um cookie. Aba anônima, outro navegador ou limpar os cookies permite votar de novo com **outro** apelido (o mesmo apelido é bloqueado). Se aparecer voto duplicado, apague pelo admin.
- Quem trocar de celular perde o acesso ao próprio voto. O admin pode apagar o voto antigo pra pessoa votar de novo com o mesmo apelido.
