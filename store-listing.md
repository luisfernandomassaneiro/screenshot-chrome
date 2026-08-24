# Ficha da Chrome Web Store — textos prontos

Copie e cole cada campo no painel de desenvolvedor ao publicar a extensão.

---

## Nome
```
Print da Página Inteira
```

## Descrição curta (resumo — máx. 132 caracteres)
```
Captura a página inteira rolando até o fim e baixa como PNG ou JPG. Funciona até em sistemas com rolagem interna.
```

## Descrição detalhada
```
Print da Página Inteira captura TODA a página — do topo ao rodapé — e entrega uma imagem PNG ou JPG com um único clique.

Diferente de um print comum (que pega só a parte visível na tela), esta extensão rola a página de verdade, captura cada trecho e costura tudo numa imagem só. Por isso funciona onde outras falham:

✔ Sites normais e páginas longas
✔ Páginas com cabeçalho fixo (sem repetir o cabeçalho na imagem)
✔ Sistemas e apps modernos (Angular, React) onde a rolagem acontece dentro de um painel interno, não na página toda

COMO USAR
1. Abra a página que quer capturar.
2. Clique no ícone da extensão.
3. Escolha PNG ou JPG e clique em "Capturar página inteira".
4. A página rola sozinha por alguns segundos — aguarde.
5. A imagem é baixada automaticamente.

PRIVACIDADE
A extensão não coleta, armazena nem envia nenhum dado. Tudo acontece no seu navegador. A imagem é gerada localmente e vai direto para os seus downloads.

OBSERVAÇÕES
• Páginas internas do navegador (chrome://, Web Store) não podem ser capturadas — é uma restrição do próprio Chrome.
• Enquanto captura, não role a página nem troque de aba.
```

## Categoria
```
Ferramentas (Tools) / Produtividade
```

## Idioma
```
Português (Brasil)
```

---

## Justificativas de permissão (aba "Práticas de privacidade")

A revisão pede uma frase justificando cada permissão. Use estas:

- **activeTab**
  ```
  Necessária para acessar a aba atual apenas quando o usuário clica no botão de captura, a fim de tirar o print da página que ele está vendo.
  ```

- **scripting**
  ```
  Necessária para medir a altura real da página e rolá-la em passos durante a captura, garantindo que a imagem final contenha a página inteira.
  ```

- **downloads**
  ```
  Necessária para salvar a imagem capturada (PNG/JPG) na pasta de downloads do usuário.
  ```

- **Uso de dados / coleta**
  ```
  Esta extensão NÃO coleta dados do usuário. Nenhuma informação é transmitida para fora do navegador.
  ```
  Marque as caixas confirmando que os dados NÃO são vendidos, NÃO são usados para fins não relacionados e NÃO servem para checar crédito/empréstimo.

- **Política de single purpose (propósito único)**
  ```
  O único propósito da extensão é capturar a página inteira aberta na aba atual e salvá-la como imagem.
  ```

---

## Imagens necessárias

- **Ícone da loja:** 128×128 (já incluído no pacote: `icons/icon128.png`).
- **Screenshots:** pelo menos 1, no tamanho **1280×800** ou **640×400** (PNG/JPG).
- **Imagem promocional pequena (opcional):** 440×280.

> Peça para gerarem as screenshots 1280×800 se ainda não tiver.
