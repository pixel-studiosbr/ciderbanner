# Cinderbanner — localização PT-BR + Pixel ID

Esta é a versão em português do projeto original, acrescida dos botões Pixel ID e Pixel Medals. Não é uma recriação. As artes, mapas, campanha, regras de combate e salvamento original permanecem. Licença e créditos originais preservados. A autorização de distribuição dos elementos não cobertos expressamente pela licença do código continua sendo responsabilidade do distribuidor.

## Antes de publicar

1. No Firebase Console, abra o projeto existente `pixel-id-bd00c` → Firestore Database → Regras. Faça uma cópia das regras atualmente publicadas.
2. Abra `firebase/Regras-Firebase-Cinderbanner-ADICIONAR.txt` e cole o conteúdo **dentro** do bloco `match /databases/{database}/documents { ... }`, como irmão de `match /players/{uid}`. Não substitua as regras existentes. O arquivo é um fragmento, não um conjunto completo de regras. Se preferir a arquitetura `spec(game)`/`approved(game,payload)`, use o arquivo alternativo, preservando todos os outros jogos. Regras genéricas permissivas existentes podem sobrepor as restrições específicas, por isso revise o conjunto final antes de publicar.
3. Publique as regras. No Authentication → Settings → Authorized domains, confirme que o domínio de publicação do jogo (por exemplo, `SEU-USUARIO.github.io`) está cadastrado e que os métodos e-mail/senha e Google estão ativos. A configuração web pública do projeto já está em `src/pixel/config.js`. Nenhuma chave de serviço é necessária.
4. Envie os arquivos extraídos para a raiz do repositório GitHub, incluindo `.github/workflows/pages.yml`. Em Settings → Pages, escolha GitHub Actions. O workflow existente instala as dependências, executa os testes (inclusive Pixel Medals), compila e publica `dist/`.
5. Abra o jogo publicado, acesse Pixel ID, entre com uma conta verificada, e confirme que o perfil existe. Se for conta nova, finalize o apelido e avatar. O jogo publicará automaticamente a ficha `pixelReleases/cinderbanner` na primeira sincronização, se ainda não existir. Alternativamente, crie manualmente esse documento com o campo `payload` do tipo **string** e copie exatamente o conteúdo de `firebase/Cinderbanner-pixelReleases-payload.txt` (sem espaços ou quebra de linha adicional). O hash das regras corresponde à string exata.
6. Jogue a primeira batalha e confira a medalha no menu Pixel Medals e em `players/{uid}/achievementsV2/cinderbanner`. Confira o histórico em `players/{uid}/history/cinderbanner`. Se a versão do site/app lê `pixelReleases` dinamicamente, o jogo deve aparecer sem editar o HTML. O catálogo usa `cover: -1` como capa genérica até que o site tenha uma referência à arte do Cinderbanner. A inclusão visual no catálogo do Pixel Console não foi feita nesta entrega.

## Conteúdo

- 40 medalhas: 18 bronze, 14 prata, 7 ouro e 1 Pixel (exige as outras 39).
- IDs estáveis `cinderbanner_01` a `cinderbanner_40`, flags booleanas, como os outros jogos do Pixel ID. Catálogo em `firebase/Cinderbanner-catalogo.json`.
- Eventos: vitória em cada uma das 20 batalhas; progressão real do save, contratação, florins, nível e classe; estatísticas de aliados nas vitórias, dano, cura, inimigos derrotados, vitória sem quedas e vitória no Difícil. Estatísticas de combate são contabilizadas no término da batalha, após a linha temporal final. Derrotas, retiradas e demos não incrementam esses contadores. Estatísticas de vitórias anteriores à integração não são retrocalculadas; o progresso existente pode liberar medalhas de campanha quando o save for gravado novamente.
- Jogo continua acessível sem internet / autenticação; conquistas locais são separadas por conta ou visitante e ficam no navegador. É possível importar explicitamente as medalhas já desbloqueadas como visitante; contadores parciais não são transferidos. O save original da campanha continua local e compartilhado neste navegador (não é um save em nuvem nem um save distinto por Pixel ID).
- A medalha Pixel só é permitida pelas regras se as outras 39 estiverem presentes, e flags já registradas não podem ser removidas em updates. As regras garantem a forma e propriedade dos documentos, mas não comprovam partidas reais: o jogo roda no cliente e não tem servidor antitrapaça.
- Google usa popup; em WebViews que não permitem login Google, abra em navegador compatível. Sessões podem exigir login novamente em outra origem/dispositivo.

## Teste local

Com Node.js 22: `npm ci`, `npm test`, `npm run dev`. Abra o endereço informado pelo Vite. Para o pacote estático: `npm run build`.

Validado nesta entrega: sintaxe dos arquivos modificados, testes de mapas/rewind/simulação originais, testes unitários das 40 medalhas, consistência dos IDs e hash do catálogo. Não foi possível concluir a instalação das dependências neste ambiente; a build Vite, a interface completa no navegador, as regras no emulador/produção e o login real Firebase ainda precisam ser validados no seu ambiente. Não publiquei regras nem alterei o Firebase real.
