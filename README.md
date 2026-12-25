# Pokédex

Catálogo com os 1.025 Pokémon das 9 gerações. Procure pelo nome, número, tipo, geração, cor, habitat, formato, habilidade ou força, e abra a ficha de cada um com status, fraquezas e evoluções. Funciona como app no celular (PWA): no Chrome do Android, use "Adicionar à tela inicial".

Na ficha, o botão 🔊 Ouvir fala o nome e a descrição, e os outros 🔊 leem cada parte em voz alta, com a voz em português do próprio aparelho.

**Foto** (abre a câmera), **Galeria** e **Descrever** usam uma função no Cloudflare (`worker/worker.js`, Workers AI), com limite de 50 buscas por dia somando todo mundo. A foto é reduzida no aparelho e não é guardada pela função. É um palpite: vai bem com os Pokémon famosos e com cartas, e erra bastante com os menos conhecidos.

**Busca por foto melhorada:** com um download único de 99 MB (automático ao abrir; nos dados móveis, só pelo botão no topo), a foto é comparada no próprio aparelho com os 1.025 Pokémon e o app mostra os 6 mais parecidos. Não envia a foto, não tem limite e funciona sem internet. Usa o [SigLIP](https://huggingface.co/google/siglip-base-patch16-224) (Google, Apache 2.0) com o [ONNX Runtime Web](https://onnxruntime.ai) (Microsoft, MIT), na pasta `ia1/`.

Dados da [PokéAPI](https://pokeapi.co) (`data.json`, gerado a partir dos CSVs do repositório da PokéAPI). As imagens são carregadas direto do repositório de sprites da PokéAPI. Pokémon é marca da Nintendo, Game Freak e Creatures. Projeto de fã, sem fins comerciais.
