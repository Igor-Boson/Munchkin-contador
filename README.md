# Contador Munchkin

Contador de níveis para Munchkin, feito como PWA: abre no navegador do celular, instala na tela inicial e funciona offline.

## O que faz

- **Jogadores salvos.** Cadastre a galera uma vez; nas próximas partidas é só tocar nos nomes. A ordem dos toques vira a ordem dos turnos, e quem jogou por último aparece primeiro.
- **Quadradinhos com o nível** de cada jogador (cabem 6 na tela), com indicação de quem lidera, de quem está na vez e de quem está a 1 nível de vencer.
- **Exclusão à prova de engano.** Nada some com um toque: tirar alguém da partida ou apagar dos salvos exige segurar o botão, e logo depois aparece a opção Desfazer.
- **Desfazer geral.** O botão no topo desfaz qualquer mudança da partida, uma por vez.
- **Combate.** Quem luta, quem ajuda, bônus, vários monstros, Guerreiro vence empates, fuga com dado.
- **Dado**, troca de sexo do personagem, sorteio de quem começa, modo épico (nível 20).
- **Vitória** detectada automaticamente, com placar final e histórico de partidas e vitórias por jogador.
- Tela fica acesa durante a partida.

Os dados ficam só no aparelho (localStorage). Não há servidor.

## Rodar local

```sh
python3 -m http.server 8000
# abra http://localhost:8000
```

## Publicar

Qualquer hospedagem estática serve. No GitHub Pages: Settings → Pages → Deploy from a branch → escolha o branch e a pasta `/ (root)`.
Ao publicar uma versão nova, troque `VERSION` em `sw.js` para os celulares baixarem a atualização.
