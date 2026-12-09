# Manual do Usuário — GUST

**GUST — Grayscale Ultrasound System Technology**

Aplicação: <https://marcuscattem.github.io/GUST/>

Repositório: <https://github.com/marcuscattem/GUST>
Manual atualizado em: 27 de julho de 2026

## 1. Apresentação

O GUST é uma ferramenta web para análise de imagens ultrassonográficas em escala de cinza. Ele permite abrir imagens, delimitar regiões de interesse (ROIs), calcular a ecointensidade, visualizar histogramas, realizar medidas, inserir anotações e exportar os resultados para Excel.

Todo o processamento ocorre localmente no navegador. As imagens selecionadas não são enviadas pelo GUST para um servidor.

> **Importante:** o GUST é uma ferramenta de análise de imagem. A interpretação clínica dos resultados deve ser feita por profissional qualificado e de acordo com o protocolo adotado no estudo ou serviço.

## 2. Formatos de arquivo aceitos

O GUST pode abrir:

- PNG;
- JPEG/JPG;
- WebP;
- BMP;
- DICOM não comprimido;
- DICOM com JPEG Baseline;
- DICOM com JPEG Lossless compatível.

### Aviso importante para abrir arquivos DICOM

O GUST permite abrir arquivos DICOM, inclusive arquivos com extensão `.dcm` ou `.dicom`. Entretanto, em alguns computadores o arquivo DICOM pode não aparecer imediatamente na janela de seleção.

**No Windows, ao clicar em “Abrir imagem”, talvez seja necessário mudar o filtro do Explorador de Arquivos para “Todos os arquivos” para que o DICOM seja exibido e possa ser selecionado.** Essa opção normalmente aparece no canto inferior direito da janela, no campo de tipo de arquivo.

Procedimento recomendado:

1. Clique em **Abrir imagem**.
2. Acesse a pasta em que o exame está salvo.
3. Se o arquivo DICOM não aparecer, localize o campo de tipo de arquivo na janela do Explorador.
4. Selecione **Todos os arquivos** (`*.*`).
5. Selecione o arquivo `.dcm`, `.dicom` ou o arquivo DICOM sem extensão.
6. Clique em **Abrir**.

Arquivos DICOM sem extensão também podem exigir a opção **Todos os arquivos**. Se o arquivo continuar sem abrir, ele pode usar uma compressão ou estrutura ainda não compatível com o GUST. DICOM multiframe e DICOM Big Endian não são suportados nesta versão.

## 3. Início rápido

Para realizar uma análise básica:

1. Abra o GUST em um navegador atualizado.
2. Clique em **Abrir imagem** e selecione uma ou mais imagens do mesmo paciente.
3. Confirme a escala em **Escala mm/px** quando precisar de medidas físicas.
4. Escolha uma ferramenta de ROI na barra vertical.
5. Desenhe a ROI sobre a região que deseja analisar ou use **Retângulo ROI por coordenadas** para informar os limites numericamente.
6. Consulte os resultados, o histograma e as bandas de ecointensidade no painel direito.
7. Repita o processo para outras imagens ou regiões.
8. Abra **Exportar**, escolha os conteúdos desejados e clique em **Excel**.

## 4. Barra superior

### 4.1 Seletor de idioma

Permite alternar a interface entre:

- Português;
- English;
- Español.

A mudança afeta os textos da interface, mas não altera as imagens nem os resultados calculados.

### 4.2 Coordenadas do cursor

O indicador `X` e `Y` mostra continuamente a posição do cursor sobre a imagem em pixels. Ele pode ser usado para localizar pontos, conferir alinhamentos e repetir marcações com maior precisão.

### 4.3 Desfazer

O botão **Desfazer** retorna ao estado anterior da análise. Também é possível usar:

- `Ctrl + Z` no Windows e Linux;
- `Cmd + Z` no macOS.

O histórico inclui ações como criação, movimentação, redimensionamento e exclusão de ROIs, medidas e textos. O GUST mantém até 80 estados no histórico da sessão.

### 4.4 Demo

O botão **Demo** carrega uma imagem demonstrativa. Use essa função para conhecer a interface e testar as ferramentas sem precisar selecionar um arquivo próprio.

### 4.5 Abrir imagem

Abre uma ou várias imagens. Para selecionar vários arquivos, use `Ctrl` no Windows/Linux ou `Cmd` no macOS durante a seleção, conforme o comportamento do sistema operacional.

As imagens carregadas aparecem no painel **Imagens**. Cada imagem mantém suas próprias ROIs, medidas, textos e escala.

### 4.6 Exportar

O menu **Exportar** permite escolher o que será incluído no arquivo Excel:

- **Bandas EI:** quantidades e percentuais de pixels por banda de ecointensidade;
- **ROIs:** identificação e estatísticas de cada ROI;
- **Histograma 0–255:** distribuição completa dos pixels em cada nível de cinza;
- **Medidas:** distâncias, ângulos e áreas criadas.

Depois de marcar ou desmarcar as opções, clique em **Excel**. O arquivo é salvo pelo navegador com o nome da análise seguido de `_GUST.xlsx`. Os valores decimais exportados seguem o separador decimal escolhido nas configurações.

### 4.7 Configurações de análise

O botão com controles deslizantes abre as configurações de filtro de cor, bandas de EI, ROI rápido e formato numérico.

### 4.8 Formato numérico

Por padrão, o GUST usa a **vírgula como separador decimal**. Os valores não usam separador de milhar. Por exemplo:

- `131,517` para um valor decimal;
- `24321` para uma contagem inteira de pixels.

No menu **Configurações de análise**, marque **Usar ponto como separador decimal** para mudar o padrão. Depois da alteração:

- `131,517` passa a ser exibido como `131.517`;
- números inteiros continuam sem agrupamento, por exemplo `24321`;
- uma pequena mensagem no painel direito informa qual separador decimal está ativo;
- os valores decimais exportados para Excel passam a usar o ponto;
- a preferência fica armazenada no navegador para os próximos acessos.

Desmarque a opção para retornar à vírgula decimal. A troca modifica apenas a apresentação dos números e sua representação na exportação; não altera os cálculos.

## 5. Navegação e seleção

### 5.1 Selecionar, mover e editar

A ferramenta de seta é usada para:

- selecionar uma ROI, medida ou texto;
- mover um objeto selecionado;
- redimensionar formas pelas alças pequenas posicionadas nas bordas e nos vértices;
- reposicionar vértices de polígonos;
- arrastar a imagem quando nenhum objeto estiver sendo editado.

Ao selecionar um objeto, ele também é destacado em sua lista correspondente. As alças foram dimensionadas para permitir ajustes finos sem ocultar uma parte grande da área de interesse.

### 5.2 Zoom

Use a roda do mouse sobre a área da imagem para aproximar ou afastar. O zoom altera somente a visualização; os pixels originais e os resultados não são modificados.

### 5.3 Movimentação da imagem

Com a ferramenta de seleção ativa, arraste uma área livre para reposicionar a imagem dentro do visualizador. Isso é útil após aplicar zoom.

### 5.4 Exclusão por teclado

Selecione uma ROI, medida ou anotação e pressione `Delete` ou `Backspace` para excluí-la. A exclusão também pode ser desfeita.

## 6. Painel Imagens

O painel **Imagens** lista todos os arquivos carregados. Clique em um item para tornar aquela imagem ativa.

Para cada imagem, o GUST pode mostrar:

- nome do arquivo;
- origem da imagem, como `IMG` ou `DICOM`;
- dimensões em pixels;
- escala identificada automaticamente, quando disponível;
- quantidade de ROIs;
- EI média ponderada das ROIs da imagem.

Ao trocar de imagem, as ROIs, medidas, anotações, escala e resultados correspondentes são restaurados.

## 7. Parâmetros

### 7.1 Raio em pixels

O campo **Raio px** define o raio usado pela função **Círculo com raio fixo**. Digite o valor desejado antes de criar a ROI circular.

### 7.2 Círculo com raio fixo

Quando essa opção está marcada, a ferramenta de ROI circular cria um círculo com o raio definido em **Raio px**. Basta clicar no centro desejado. Essa função ajuda a padronizar ROIs circulares com o mesmo tamanho.

Quando a opção está desmarcada, clique e arraste para definir livremente o tamanho do círculo.

### 7.3 Escala mm/px

O campo **Escala mm/px** informa quantos milímetros correspondem a um pixel. Ele é essencial para converter medidas em milímetros, centímetros, milímetros quadrados ou centímetros quadrados.

Em arquivos DICOM compatíveis, o GUST tenta preencher a escala automaticamente a partir dos metadados. Também pode tentar recuperar a escala de JPEGs convertidos de DICOM quando os metadados foram preservados.

Sempre confira o valor antes de usar uma medida física. Se a escala automática não estiver disponível ou não estiver correta, digite manualmente o valor obtido no equipamento ou no protocolo da imagem.

### 7.4 Unidade

Escolhe a unidade de apresentação das medidas:

- **px:** pixels e pixels quadrados;
- **mm:** milímetros e milímetros quadrados;
- **cm:** centímetros e centímetros quadrados.

Ângulos são sempre apresentados em graus.

## 8. Ferramentas de ROI

ROI significa *Region of Interest* ou região de interesse. Os pixels dentro da ROI são usados para calcular a ecointensidade e as demais estatísticas.

### 8.1 ROI retangular

1. Selecione **Retângulo**.
2. Clique em um canto da região.
3. Arraste até o canto oposto.
4. Solte para finalizar.

Depois, use a ferramenta de seleção para mover ou redimensionar o retângulo.

### 8.2 ROI circular

1. Selecione **Círculo**.
2. Com o raio fixo desativado, clique no centro e arraste até o raio desejado.
3. Com o raio fixo ativado, clique uma vez no centro desejado.

O círculo pode ser movido e redimensionado depois de criado.

### 8.3 ROI elíptica

1. Selecione **Elipse**.
2. Clique e arraste para definir os eixos horizontal e vertical.
3. Solte para finalizar.

A elipse pode ser movida e redimensionada pelas alças.

### 8.4 ROI de mão livre

1. Selecione **Mão livre**.
2. Pressione o botão do mouse no início do contorno.
3. Desenhe continuamente ao redor da região.
4. Solte o botão para fechar a forma.

A ROI livre pode ser selecionada e movida como conjunto. Nesta versão, seu contorno não possui edição individual por alças após a criação.

### 8.5 ROI poligonal

1. Selecione **Polígono**.
2. Clique em cada vértice da região.
3. Clique novamente no primeiro ponto para fechar o polígono.

Depois de criado, o polígono pode ser movido como conjunto. Com a ferramenta de seleção, seus vértices podem ser reposicionados individualmente.

### 8.6 ROI retangular por coordenadas

Essa ferramenta cria uma ROI retangular com limites numéricos exatos.

1. Carregue e selecione uma imagem.
2. Na seção **ROI** da barra vertical, clique em **Retângulo ROI por coordenadas**.
3. Observe no painel os limites permitidos para `X` e `Y`, definidos pelo tamanho da imagem.
4. Preencha:
   - **X inicial:** coordenada horizontal do primeiro canto;
   - **Y inicial:** coordenada vertical do primeiro canto;
   - **X final:** coordenada horizontal do canto oposto;
   - **Y final:** coordenada vertical do canto oposto.
5. Clique em **Criar retângulo**.

O GUST aceita coordenadas decimais digitadas com vírgula ou ponto. Os quatro valores devem estar dentro dos limites mostrados no painel e precisam formar um retângulo com largura e altura válidas. Se algum valor estiver ausente, for inválido ou ultrapassar a imagem, o painel apresentará uma mensagem e não criará a ROI.

Depois da criação, a ROI funciona como qualquer ROI retangular: pode ser selecionada, movida, redimensionada pelas alças, excluída, desfeita e incluída na exportação. Sua ecointensidade é calculada automaticamente.

> **Interpretação das coordenadas:** `X` cresce da esquerda para a direita e `Y` cresce de cima para baixo. Os pontos inicial e final representam cantos opostos do retângulo; portanto, a ferramenta também funciona quando os valores finais são menores que os iniciais.

### 8.7 Lista de ROIs

A lista mostra as ROIs da imagem ativa. Clique em uma ROI da lista para selecioná-la e exibir seus resultados.

Cada item pode apresentar o tipo da forma, a quantidade de pixels válidos e a EI média. O botão **Excluir ROI** remove a ROI selecionada.

## 9. Resultados da análise de ROI

Ao criar ou selecionar uma ROI, o painel **Resultado** apresenta:

- **ROI:** identificação da região selecionada;
- **Pixels:** quantidade de pixels válidos analisados;
- **EI média:** média dos níveis de cinza dos pixels;
- **DP:** desvio-padrão da ecointensidade;
- **Mediana:** valor central da distribuição;
- **Moda:** valor de cinza mais frequente;
- **Min/Max:** menor e maior valor de cinza encontrados.

Os níveis de cinza variam de 0 a 255, em que 0 corresponde ao preto e 255 corresponde ao branco.

### 9.1 Painel Paciente

O painel **Paciente** resume todas as imagens carregadas na sessão:

- número de imagens;
- total de ROIs;
- EI média conjunta;
- total de pixels analisados.

Esse resumo é útil quando várias imagens da mesma pessoa fazem parte da análise.

### 9.2 Histograma

O histograma apresenta a distribuição dos pixels da ROI selecionada nos níveis de cinza de 0 a 255. As cores das barras seguem as bandas de EI configuradas.

O gráfico é atualizado automaticamente quando você:

- seleciona outra ROI;
- muda a segmentação das bandas;
- altera as cores das bandas;
- ativa ou modifica filtros de cor.

### 9.3 Percentuais por banda

O painel **Percentuais** mostra quantos pixels e qual percentual da ROI pertencem a cada faixa de ecointensidade.

## 10. Bandas de ecointensidade

Nas configurações, escolha uma das segmentações rápidas:

- **50:** bandas com intervalos de aproximadamente 50 níveis;
- **25:** bandas com intervalos de aproximadamente 25 níveis.

No botão de engrenagem das bandas, é possível:

- definir uma segmentação personalizada entre 1 e 255;
- escolher uma cor para cada banda;
- restaurar as cores padrão.

As configurações de banda são aplicadas à legenda, ao histograma, aos percentuais, ao painel ROI rápido e à exportação.

## 11. ROI rápido

Ao finalizar ou selecionar uma ROI, o painel flutuante **ROI rápido** pode apresentar imediatamente:

- nome da ROI;
- EI média;
- percentuais e quantidades de pixels das primeiras bandas;
- resumo das demais bandas.

O painel pode ser arrastado pelo cabeçalho e fechado no botão `×`. Marque **Desativar ROI rápido** nas configurações para impedir que ele seja aberto automaticamente.

## 12. Filtro de cor

O filtro de cor serve para retirar da análise pixels coloridos que não fazem parte do tecido em escala de cinza, como marcações, textos, escalas ou sobreposições do aparelho.

### 12.1 Ignorar pixels coloridos

Marque **Ignorar pixels coloridos** para excluir automaticamente pixels cujo nível de diferença entre os canais vermelho, verde e azul ultrapasse a tolerância definida.

### 12.2 Tolerância

O campo **Tolerância** controla o quanto um pixel pode variar entre os canais de cor antes de ser considerado colorido. Valores menores tornam o filtro mais rigoroso; valores maiores aceitam diferenças maiores como tons de cinza.

Após modificar a tolerância, confira visualmente e nos resultados se o comportamento é adequado ao seu protocolo.

### 12.3 Adicionar uma cor específica

1. Escolha uma cor no seletor.
2. Clique em **Adicionar**.
3. A cor aparecerá na lista de cores ignoradas.

Pixels próximos dessa cor, conforme a tolerância, deixarão de participar do cálculo.

### 12.4 Conta-gotas

1. Clique em **Conta-gotas**.
2. Clique sobre a cor que deseja ignorar diretamente na imagem.
3. A cor será adicionada à lista.

### 12.5 Limpar cores ignoradas

Clique em **Limpar** para remover todas as cores específicas da lista. Isso não desativa necessariamente o filtro geral **Ignorar pixels coloridos**.

## 13. Ferramentas de medida

As medidas são independentes das ROIs e não alteram a análise de ecointensidade.

### 13.1 Distância

Selecione **Distância**, clique no ponto inicial e arraste até o ponto final. A medida será mostrada na unidade escolhida.

Com a ferramenta de seleção, é possível mover a linha ou ajustar suas extremidades.

### 13.2 Ângulo

A medida angular usa três pontos: o primeiro lado, o vértice e o segundo lado. Clique nos pontos indicados pela interação da ferramenta para formar o ângulo. O resultado é apresentado em graus.

Os pontos podem ser reajustados após a criação.

### 13.3 Área retangular

Selecione **Área retangular** e clique e arraste sobre a região. O GUST calcula largura, altura e área conforme a escala e a unidade escolhidas.

### 13.4 Área circular

Selecione **Área circular**, clique no centro e arraste para definir o raio. O GUST calcula a área do círculo.

### 13.5 Área elipsoide

Selecione **Área elipsoide** e arraste para definir os eixos. O GUST calcula a área da elipse.

### 13.6 Área livre

Selecione **Área livre**, mantenha o botão do mouse pressionado e contorne a região. Solte para fechar e calcular a área.

A forma pode ser movida como conjunto, mas seu contorno não possui edição individual por alças nesta versão.

### 13.7 Área poligonal

Selecione **Área poligonal**, clique nos vértices e clique novamente no primeiro ponto para fechar. O polígono pode ser movido e seus vértices podem ser reajustados.

### 13.8 Área retangular por coordenadas

Essa ferramenta cria uma medida de área retangular a partir de limites numéricos exatos.

1. Carregue e selecione uma imagem.
2. Na seção **MED** da barra vertical, clique em **Área retangular por coordenadas**.
3. Confira os limites de `X` e `Y` apresentados no painel.
4. Informe **X inicial**, **Y inicial**, **X final** e **Y final**.
5. Clique em **Criar retângulo**.

É possível digitar as coordenadas com vírgula ou ponto decimal. Todos os valores devem estar dentro da imagem e formar uma área válida. Após a criação, o resultado aparece na lista **Medidas** usando a unidade escolhida em **Parâmetros**:

- `px²` quando a unidade é `px`;
- `mm²` quando a unidade é `mm`;
- `cm²` quando a unidade é `cm`.

A medida pode ser selecionada, movida, reajustada pelas alças, excluída, desfeita e incluída na exportação. Para resultados em `mm²` ou `cm²`, confirme antes a **Escala mm/px**.

### 13.9 Lista de medidas

A lista **Medidas** contém todas as medidas da imagem ativa. Clique em um item para selecioná-lo. O botão **Excluir medida** remove a medida selecionada.

> **Atenção:** resultados em milímetros ou centímetros dependem da escala `mm/px`. Uma escala incorreta produz medidas físicas incorretas. Se não houver escala confiável, use pixels ou faça a calibração antes da medição.

## 14. Ferramenta de texto

A ferramenta **Texto** insere uma anotação visual sobre a imagem.

1. Selecione **Texto**.
2. Clique no local em que a anotação deve aparecer.
3. Digite o conteúdo.
4. Escolha o tamanho da fonte, entre 8 e 96.
5. Escolha a fonte: Arial, Georgia, Times ou Courier.
6. Se desejar, ative **Fundo** e escolha a cor de fundo.
7. Clique em **Aplicar**.

Um texto existente pode ser selecionado para editar, mover ou excluir. Também pode ser removido com `Delete` ou `Backspace`.

As anotações são sobreposições visuais e não alteram os pixels originais usados no cálculo das ROIs.

## 15. Trabalho com várias imagens

O GUST permite abrir várias imagens da mesma pessoa em uma única sessão. Cada imagem mantém separadamente:

- escala;
- ROIs;
- medidas;
- anotações;
- objeto selecionado;
- resultados.

Use a lista **Imagens** para alternar entre elas. O painel **Paciente** combina os resultados das ROIs carregadas na sessão.

Para evitar misturar indivíduos, recomenda-se analisar apenas imagens do mesmo paciente antes de exportar. Depois, recarregue a página para iniciar uma nova sessão para outro paciente.

## 16. Informações de paciente em DICOM

Quando disponíveis e legíveis, o GUST pode extrair dos metadados DICOM o nome e o identificador do paciente. A presença dessas informações depende do arquivo fornecido.

Antes de compartilhar capturas, planilhas ou arquivos, confirme se existem dados identificáveis. Siga as normas de privacidade, ética e proteção de dados aplicáveis ao seu serviço ou pesquisa.

## 17. Exportação e análises avançadas

Antes de exportar:

1. Confira se todas as imagens pertencem ao mesmo paciente.
2. Revise as ROIs e medidas.
3. Confirme a escala de cada imagem.
4. Confira os filtros de cor e as bandas de EI.
5. Abra **Exportar**.
6. Marque as seções que deseja incluir.
7. Clique em **Excel**.

Dependendo das opções selecionadas, a planilha pode incluir dados das imagens, estatísticas das ROIs, bandas de EI, histograma completo de 0 a 255 e medidas geométricas.

### 17.1 Separador decimal na exportação

A exportação acompanha a configuração numérica da interface:

- com a opção de ponto desmarcada, os valores decimais são exportados com vírgula, como `77,379`;
- com **Usar ponto como separador decimal** marcada, são exportados com ponto, como `77.379`;
- contagens inteiras não recebem separador de milhar, como `24321`.

Defina o formato desejado antes de clicar em **Excel**. A escolha não altera a precisão dos cálculos; muda somente a forma textual dos valores decimais exportados.

### 17.2 Barra Avançado

Ligue **Avançado** na barra principal. As chaves aparecem logo abaixo dela, e os cálculos acompanham as ROIs da imagem ativa. Os números da ROI selecionada aparecem no painel **Resultado**.

- **GLCM** apresenta contraste, correlação, homogeneidade, entropia e energia a partir dos pares de pixels dentro da ROI.
- **Entropia local** apresenta a média e o desvio-padrão da entropia das vizinhanças em bits. O GUST usa uma janela de 9 × 9 pixels e 32 níveis de cinza.
- **Anisotropia** apresenta o índice direcional da GLCM. Para obter também o TAI, selecione **Longitudinal** em **Plano** e confirme a escala da imagem.
- **Mapa sobre a imagem** colore a entropia local dentro da ROI selecionada. Tons mais escuros e azulados indicam valores mais baixos e tons mais quentes indicam valores mais altos. O mapa acompanha a seleção e é atualizado ao editar a ROI. A chave pode ser usada com **Entropia local** desligada.

### 17.3 Exportar resultados avançados

Em **Exportar**, marque **Avançado** e escolha **CSV**, **Excel** ou **JSON**. O arquivo inclui os resultados das análises ligadas para as ROIs das imagens carregadas. Se apenas **Mapa sobre a imagem** estiver ligado, entram os valores numéricos de entropia local. O mapa colorido é exibido no visualizador.

O **CSV** traz uma linha por ROI e usa ponto e vírgula entre colunas. No **Excel**, as medidas avançadas entram na aba **ROIs** ou em uma aba **Avançado**, conforme a caixa **ROIs**, e os parâmetros ficam em uma aba separada. O **JSON** inclui os valores avançados dentro de cada ROI e registra os parâmetros usados.

## 18. Boas práticas para análises reproduzíveis

- Use imagens adquiridas com o mesmo equipamento e as mesmas configurações sempre que o protocolo exigir comparação.
- Padronize profundidade, ganho, foco e posicionamento durante a aquisição.
- Use o mesmo formato e tamanho de ROI entre avaliações quando apropriado.
- Quando o protocolo exigir limites exatos, use as ferramentas retangulares por coordenadas e registre os valores de `X` e `Y`.
- Para círculos padronizados, utilize **Círculo com raio fixo**.
- Registre a escala e confirme se ela pertence à imagem ativa.
- Defina previamente a segmentação das bandas e a tolerância do filtro de cor.
- Evite incluir textos, marcadores, bordas e escalas do equipamento dentro da ROI.
- Exporte os resultados antes de fechar ou recarregar a página.
- Registre a versão e a data de acesso ao GUST em protocolos e publicações.

## 19. Solução de problemas

### O arquivo DICOM não aparece na janela de abertura

No Explorador de Arquivos do Windows, altere o tipo de arquivo para **Todos os arquivos** (`*.*`). Depois selecione o DICOM, inclusive se ele não tiver extensão.

### O arquivo DICOM aparece, mas não abre

O arquivo pode estar em uma codificação não suportada, ser multiframe, usar Big Endian ou estar corrompido. Tente exportar uma imagem compatível no equipamento ou visualizador DICOM, preservando a escala sempre que possível.

### A medida em mm ou cm parece incorreta

Confira o campo **Escala mm/px** da imagem ativa. Se necessário, informe manualmente a escala correta. Não use medidas físicas sem uma calibração confiável.

### A ferramenta por coordenadas não cria o retângulo

Confira se os quatro campos foram preenchidos com números, se as coordenadas estão dentro dos limites informados no painel e se os dois pontos formam largura e altura. A ferramenta aceita vírgula ou ponto decimal. Coordenadas iguais no mesmo eixo não formam uma área.

### Quero trocar a vírgula pelo ponto decimal

Abra **Configurações de análise** e marque **Usar ponto como separador decimal**. A mensagem sob os valores do painel direito será atualizada. A escolha também será aplicada aos valores decimais exportados e ficará salva no navegador.

### Os números inteiros não mostram pontos ou vírgulas de milhar

Esse é o comportamento esperado. O GUST não usa separador de milhar, independentemente do separador decimal selecionado.

### O resultado da EI inclui textos ou marcações coloridas

Ative **Ignorar pixels coloridos**, ajuste a tolerância ou use o **Conta-gotas** para adicionar as cores das marcações à lista de cores ignoradas.

### O botão Excel está desativado

Carregue ao menos uma imagem e crie conteúdo analisável. Confira também se as opções desejadas estão marcadas no menu **Exportar**.

### Não consigo editar uma forma

Ative a ferramenta **Selecionar, mover e editar** e clique na forma ou em seu item na lista. Formas livres podem ser movidas, mas não têm edição ponto a ponto nesta versão.

### Fechei ou atualizei a página e perdi a análise

O GUST funciona localmente e não mantém um projeto salvo no servidor. Exporte os resultados antes de fechar ou atualizar a página.

## 20. Limitações importantes

- Não há salvamento permanente da sessão no servidor.
- DICOM multiframe não é suportado.
- DICOM Big Endian não é suportado.
- Alguns tipos de compressão DICOM podem não abrir.
- A extração automática de escala depende dos metadados disponíveis.
- A escala obtida de JPEG convertido deve ser conferida antes do uso.
- Formas livres não possuem edição individual do contorno depois de finalizadas.
- Os resultados dependem da qualidade e padronização da aquisição da imagem e da marcação da ROI.

## 21. Encerramento seguro da análise

Antes de fechar o GUST:

1. Revise as imagens e ROIs.
2. Confirme os filtros e a escala.
3. Exporte o arquivo Excel.
4. Verifique se o download foi concluído e se a planilha abre corretamente.
5. Armazene o arquivo conforme o protocolo de segurança e privacidade adotado.
