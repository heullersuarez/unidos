import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { Skeleton } from '@/components/Skeleton';
import { ApiClient } from '@/utils/api';

type ContentResponse = {
  key: string;
  value: string | null;
};

export default function RulesScreen() {
  const { user } = useApp();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const defaultRegulationTitleLine1 = 'UNIDOS FUTEBOL CLUBE 1991';
  const defaultRegulationTitleLine1b = 'ADM 25/27';
  const defaultRegulationTitleLine2 = '2020';
  const defaultRegulationTitleLine3 = 'REGULAMENTO 2026';
  const defaultDirectoriaTitle = 'DIRETORIA RESPONSÁVEL COMPOSTA PELOS SEGUINTES MEMBROS:';
  const defaultEndingTitle = 'ASSOCIAÇÃO ESPORTIVA UNIDOS FUTEBOL CLUBE 1991';
  const defaultEndingSubtitle = 'ADM 2025/2027';

  const defaultDirectoryMembers = [
    'Nival (Presidente)',
    'Juliano (Vice-presidente)',
    'Bruno Cross (1º Tesoureiro)',
    'Kellvyn (2º Tesoureiro)',
    'Jucão (1º Conselheiro Fiscal)',
    'Luizão (2º Conselheiro Fiscal)',
    'Luan (Secretário)',
    'Felipe (Secretário)',
  ];
  const defaultDirectoryMembersText = defaultDirectoryMembers.join('\n');

  const defaultRegulationText = `1 - A lista de presença quando na modalidade Presencial, deverá ser assinada pelo próprio atleta na sede do clube e ficará a cargo dos membros da diretoria, que poderão indicar outro atleta que ficará responsável pela mesma, no caso de necessidade.

     1º - A lista de presença poderá ser na modalidade on-line através de Aplicativo de Mensagem ou outra forma indicada pela diretoria, e da mesma forma, deverá ser "assinada" pelo atleta com indicação clara de que irá participar do treino;

     a) A lista on-line irá ser aberta em horário previamente avisado pela Diretoria e o atleta que "assinar", poderá retirar a sua assinatura até as 20h do mesmo dia da abertura da lista caso não vá mais por algum motivo, participar do treino;

     b) Quando a lista de presença for na modalidade on-line, o atleta que confirmar presença, deverá estar presente na sede, apto para o jogo, até às 06h30min quanto ao primeiro treino (veteranos), e até às 08h quanto ao segundo treino (+ novos), sob pena de não estando, ser retirado da lista de presença e ser considerado faltoso para todos os efeitos;

     c) O atleta que confirmar presença quando a lista for na modalidade on-line e não comparecer nos horários acima descritos, além de ser considerado faltoso, será advertido com o Cartão Disciplinar Azul, que corresponde a uma punição financeira no importe de R$ 20,00 (vinte reais), que deverá ser paga para que o atleta esteja apto a participar de novos treinos;

     2º - Somente poderá assinar a lista de presença quem estiver apto e for participar do jogo.

3 - É proibida a assinatura da lista Presencial após às 06h30 (primeiro jogo) e 08h00 (segundo jogo), bem como a lista On-line, após às 20h do dia da abertura da mesma;

     1º - Se o atleta assinar a lista de presença e por quaisquer motivos não participar do jogo, será considerado ausente para todos os efeitos.

4 - O atleta que assinar a lista seja Presencial ou On-line, e que se encontrar presente na sede no horário estabelecido neste regulamento, se retirar e retornar após o horário de fechamento da assinatura Presencial ou de tolerância para a presença, no caso de assinatura on-line, irá para o último da fila dos participantes do treino e jogará apenas o segundo tempo.

5 - O atleta faltoso somente poderá jogar o segundo tempo da próxima partida que se fizer presente, a menos que seja para completar as equipes.

6 - O atleta que chegar após o encerramento do horário de assinatura da lista Presencial ou se comparecer a sede para o treino sem ter assinado a lista quando for na modalidade On-line, somente jogará caso um atleta do campo de jogo ceda o seu lugar, e os demais atletas substitutos, respeitando o direito de preferência de acordo com seu lugar na lista, também ceda à sua vez ou para completar as equipes.

7 - Se algum atleta se machucar ou por cansaço tiver que abandonar o jogo, deverá ser substituído seguindo a ordem de assinatura da lista, mesmo que o substituto tenha deixado o campo no intervalo, no caso do segundo tempo.

1º - O Atleta a ser substituído, se for no segundo tempo, somente poderá ser trocado por outro atleta que componha o mesmo time, mesma cor de camisa, respeitando a ordem de assinatura da lista. Caso, o atleta for ser substituído ainda no primeiro tempo, o próximo da lista deverá substituí-lo conforme caput deste artigo;

8 - As equipes serão formadas por 10 jogadores de linha mais o goleiro, e somente entrarão jogando os 20 primeiros que assinarem a lista, devendo ter preferência aqueles que participaram do jogo anterior.

9 - O atleta que for expulso poderá ser substituído, e para tanto deverá ser respeitado à ordem de assinatura da lista e deverá ser alguém do mesmo time do expulso se a expulsão ocorrer no segundo tempo.

10 - O atleta que for punido com cartão amarelo pagará R$ 10,00 (dez reais), e com cartão vermelho, R$ 15,00 (quinze reais), e não será suspenso para a próxima partida, porém terá que efetuar o pagamento do respectivo cartão para ficar apto à jogar, tanto o amarelo quanto o cartão vermelho.

11 - O atleta que abandonar o campo automaticamente estará suspenso para o próximo jogo, e poderá ser julgado pela comissão.

12 - O atleta que atirar a bola fora do campo deverá buscá-la, ou alguém do seu time o fará por ele, ou ainda, alguém que não estiver participando da partida poderá fazer.

13 - O atleta que sofrer a infração (falta), terá direito de cobrá-la ou poderá indicar outro atleta para executá-la em seu lugar.

14 - Todos os atletas têm obrigação de colaborar com a marcação do campo, a colocação das redes e bandeirinhas, e recolhimento das bolas, bem como zelar pelos bens do clube, etc.

15 - As ocorrências durante o jogo deverão ser relatadas em súmula pelo árbitro da partida, para os devidos fins.

16 - Quando o time jogar fora de casa, o atleta que não participar não poderá jogar a partida de volta em casa, e se tal fato ocorrer, o atleta estará automaticamente suspenso da próxima atividade em nosso campo.

17 - A diretoria ficará responsável pela escolha dos atletas para formar as respectivas equipes para a atividade de jogo, podendo seus membros indicar outros atletas para desempenharem a função.

18 - Todos os atletas que não compraram o uniforme os receberão por empréstimo do clube, e o atleta que não comparecer uniformizado, não poderá jogar.

1º - É proibido o atleta que não adquiriu o uniforme, fazer uso do mesmo fora do ambiente do jogo.

2º - O uniforme emprestado ao atleta, pertence ao clube, e o atleta que por quaisquer motivos deixar de fazer parte do quadro de atletas, deverá de imediato promover a sua devolução.

19 - A inclusão ou exclusão de qualquer atleta se dará pelo voto da maioria dos membros da comissão e, no caso de inclusão o pretenso atleta terá que ser indicado pelo presidente, para posterior votação.

20 - Será aberta uma conta bancaria especificamente para o recolhimento das mensalidades, devendo os senhores tesoureiros ficarem responsáveis de mensalmente apresentar as despesas decorrentes, as receitas e o saldo, e também elaboras uma lista interna contendo os nomes dos atletas que estiverem em dia com o pagamento, bem como dos devedores.

21 - Todo atleta associado deverá efetuar o pagamento mensal, no valor de R$ 60,00 (sessenta reais), e poderá haver um desconto ou acréscimo nos termos dos parágrafos deste artigo;

1º - O pagamento da mensalidade deverá ser efetuado até o dia 15 de cada mês, e se assim o for feito, o atleta ganhará um desconto e pagará o valor de R$ 40,00 (quarenta reais);

2º - O atleta que tiver participado de todos os treinos do mês anterior ao mês vigente, ganhará mais um desconto e pagará o valor de R$ 30,00 (trinta reais), que deverá ser feito até o dia 15 do mês vigente, sob pena de perda do desconto;

3º - O atleta que não tiver participado de nenhum treino do mês anterior ao mês vigente, pagará a mensalidade com acréscimo, e assim deverá efetuar o pagamento do valor de R$ 70,00 (setenta reais), que deverá ser feito até o dia 15 do mês vigente;

4º - O atleta poderá optar em antecipar mensalidades e efetuar o pagamento de 1 ano completo (12 meses), e assim, ganhará um desconto e pagará a quantia total de R$ 360,00 (trezentos e sessenta reais), valor esse não reembolsável, mesmo que haja a exclusão ou saída do atleta do quadro do clube e que poderá haver um acréscimo a ser pago pelo atleta pagante, se houver no período que compreende os 12 (doze) meses pagos, aumento do valor da mensalidade;

5º - O atleta que estiver em débito não poderá participar das atividades enquanto não saldar sua dívida, salvo se autorizado pela comissão.

6° - O pagamento deverá ser efetuado preferencialmente ao 1º tesoureiro, seguido pelo 2º tesoureiro, e na falta destes, para qualquer outro membro da comissão presente, ou através de transferência via PIX, chave informada pela mesma comissão, e o recibo de pagamento será dado na carteirinha específica, entregue pela diretoria, a qual o seu porte em dia de treino é obrigatório, devendo o atleta apresentar a carteirinha para recibo e para conferência de pagamento da mensalidade, sempre que solicitado por um membro da diretoria;

3° - Se o atleta não estiver portando a sua carteirinha em dia de treino e não apresentá-la quando solicitada, estará inapto para o jogo;

22 - Os goleiros são isentos de pagamento de mensalidade e assinatura, bem como o presidente da comissão;

1º - Os demais membros da diretoria também estarão isentos de assinatura, porém, não de pagamento de mensalidade;

2° - Os árbitros de ambos os treinos, quando forem também atletas do clube, estarão isentos de assinatura.

24 - O numerário arrecadado excedente será utilizado para uma confraternização de final de ano entre os atletas.

25 - O atleta não terá nenhum tipo de vínculo com o clube, que nada mais é do que uma reunião de amigos com o objetivo de se divertirem, os quais inclusive pagam para participar das atividades, não fazendo jus a nenhum tipo de direito caso venha a se contundir ou sofrer alguma lesão durante as atividades, não cabendo ao clube nenhum tipo de responsabilidade.

26 - A comissão se reunirá mensalmente para tratar de assuntos de interesse do clube.

27 - Na ausência do presidente, responderá pelo clube em quaisquer circunstância, o vice-presidente e os demais membros, sucessivamente.

28 - Haverá eleição a cada 3 (três) anos elaborada pela comissão para a escolha do presidente por parte dos atletas, e todos estes terão direito a se candidatar para o cargo de presidente, e serão permitidas reeleições.

1° - Caso não haja candidatos para o pleito a presidência, todos os atletas concorrerão ao citado cargo, com exceção do atual presidente;

2° - O Presidente eleito, deverá indicar a sua pasta administradora que será composta por atletas do clube e que será composta pelos seguintes cargos:

I – Vice-Presidente;
II - Tesoureiro 1 e Tesoureiro 2;
III – Conselheiro Fiscal 1 e Conselheiro Fiscal 2.
IV – Secretário.
P. Único – Novos cargos poderão ser criados pelo Presidente em exercício, se necessário.

30 - A Diretoria possui autonomia para mover qualquer atleta do treino dos mais novos para os veteranos e vice-versa, quando necessário.

31 - Quaisquer ocorrências não previstas neste regulamento serão dirimidas pela comissão.

"Nosso caráter é o resultado da nossa conduta"`;

  const [regulationText, setRegulationText] = useState(defaultRegulationText);
  const [regulationDraft, setRegulationDraft] = useState(defaultRegulationText);
  const [directoryMembersText, setDirectoryMembersText] = useState(defaultDirectoryMembersText);
  const [directoryMembersDraft, setDirectoryMembersDraft] = useState(defaultDirectoryMembersText);
  const [regulationTitleLine1, setRegulationTitleLine1] = useState(defaultRegulationTitleLine1);
  const [regulationTitleLine1Draft, setRegulationTitleLine1Draft] = useState(defaultRegulationTitleLine1);
  const [regulationTitleLine1b, setRegulationTitleLine1b] = useState(defaultRegulationTitleLine1b);
  const [regulationTitleLine1bDraft, setRegulationTitleLine1bDraft] = useState(defaultRegulationTitleLine1b);
  const [regulationTitleLine2, setRegulationTitleLine2] = useState(defaultRegulationTitleLine2);
  const [regulationTitleLine2Draft, setRegulationTitleLine2Draft] = useState(defaultRegulationTitleLine2);
  const [regulationTitleLine3, setRegulationTitleLine3] = useState(defaultRegulationTitleLine3);
  const [regulationTitleLine3Draft, setRegulationTitleLine3Draft] = useState(defaultRegulationTitleLine3);
  const [directoriaTitle, setDirectoriaTitle] = useState(defaultDirectoriaTitle);
  const [directoriaTitleDraft, setDirectoriaTitleDraft] = useState(defaultDirectoriaTitle);
  const [endingTitle, setEndingTitle] = useState(defaultEndingTitle);
  const [endingTitleDraft, setEndingTitleDraft] = useState(defaultEndingTitle);
  const [endingSubtitle, setEndingSubtitle] = useState(defaultEndingSubtitle);
  const [endingSubtitleDraft, setEndingSubtitleDraft] = useState(defaultEndingSubtitle);

  useEffect(() => {
    let mounted = true;

    const loadContent = async () => {
      try {
        const [
          rulesResponse,
          membersResponse,
          title1Response,
          title1bResponse,
          title2Response,
          title3Response,
          directoriaTitleResponse,
          endingTitleResponse,
          endingSubtitleResponse,
        ] = await Promise.all([
          ApiClient.get<ContentResponse>('/content/rules_text'),
          ApiClient.get<ContentResponse>('/content/rules_directory_members'),
          ApiClient.get<ContentResponse>('/content/rules_title_line_1'),
          ApiClient.get<ContentResponse>('/content/rules_title_line_1b'),
          ApiClient.get<ContentResponse>('/content/rules_title_line_2'),
          ApiClient.get<ContentResponse>('/content/rules_title_line_3'),
          ApiClient.get<ContentResponse>('/content/rules_directoria_title'),
          ApiClient.get<ContentResponse>('/content/rules_ending_title'),
          ApiClient.get<ContentResponse>('/content/rules_ending_subtitle'),
        ]);

        const loadedRules = typeof rulesResponse.value === 'string' && rulesResponse.value.length > 0
          ? rulesResponse.value
          : defaultRegulationText;
        const loadedMembers = typeof membersResponse.value === 'string' && membersResponse.value.length > 0
          ? membersResponse.value
          : defaultDirectoryMembersText;
        const loadedTitleLine1 = typeof title1Response.value === 'string' && title1Response.value.length > 0
          ? title1Response.value
          : defaultRegulationTitleLine1;
        const loadedTitleLine1b = typeof title1bResponse.value === 'string' && title1bResponse.value.length > 0
          ? title1bResponse.value
          : defaultRegulationTitleLine1b;
        const loadedTitleLine2 = typeof title2Response.value === 'string' && title2Response.value.length > 0
          ? title2Response.value
          : defaultRegulationTitleLine2;
        const loadedTitleLine3 = typeof title3Response.value === 'string' && title3Response.value.length > 0
          ? title3Response.value
          : defaultRegulationTitleLine3;
        const loadedDirectoriaTitle = typeof directoriaTitleResponse.value === 'string' && directoriaTitleResponse.value.length > 0
          ? directoriaTitleResponse.value
          : defaultDirectoriaTitle;
        const loadedEndingTitle = typeof endingTitleResponse.value === 'string' && endingTitleResponse.value.length > 0
          ? endingTitleResponse.value
          : defaultEndingTitle;
        const loadedEndingSubtitle = typeof endingSubtitleResponse.value === 'string' && endingSubtitleResponse.value.length > 0
          ? endingSubtitleResponse.value
          : defaultEndingSubtitle;

        if (!mounted) return;
        setRegulationText(loadedRules);
        setRegulationDraft(loadedRules);
        setDirectoryMembersText(loadedMembers);
        setDirectoryMembersDraft(loadedMembers);
        setRegulationTitleLine1(loadedTitleLine1);
        setRegulationTitleLine1Draft(loadedTitleLine1);
        setRegulationTitleLine1b(loadedTitleLine1b);
        setRegulationTitleLine1bDraft(loadedTitleLine1b);
        setRegulationTitleLine2(loadedTitleLine2);
        setRegulationTitleLine2Draft(loadedTitleLine2);
        setRegulationTitleLine3(loadedTitleLine3);
        setRegulationTitleLine3Draft(loadedTitleLine3);
        setDirectoriaTitle(loadedDirectoriaTitle);
        setDirectoriaTitleDraft(loadedDirectoriaTitle);
        setEndingTitle(loadedEndingTitle);
        setEndingTitleDraft(loadedEndingTitle);
        setEndingSubtitle(loadedEndingSubtitle);
        setEndingSubtitleDraft(loadedEndingSubtitle);
      } catch {
        if (!mounted) return;
        setRegulationText(defaultRegulationText);
        setRegulationDraft(defaultRegulationText);
        setDirectoryMembersText(defaultDirectoryMembersText);
        setDirectoryMembersDraft(defaultDirectoryMembersText);
        setRegulationTitleLine1(defaultRegulationTitleLine1);
        setRegulationTitleLine1Draft(defaultRegulationTitleLine1);
        setRegulationTitleLine1b(defaultRegulationTitleLine1b);
        setRegulationTitleLine1bDraft(defaultRegulationTitleLine1b);
        setRegulationTitleLine2(defaultRegulationTitleLine2);
        setRegulationTitleLine2Draft(defaultRegulationTitleLine2);
        setRegulationTitleLine3(defaultRegulationTitleLine3);
        setRegulationTitleLine3Draft(defaultRegulationTitleLine3);
        setDirectoriaTitle(defaultDirectoriaTitle);
        setDirectoriaTitleDraft(defaultDirectoriaTitle);
        setEndingTitle(defaultEndingTitle);
        setEndingTitleDraft(defaultEndingTitle);
        setEndingSubtitle(defaultEndingSubtitle);
        setEndingSubtitleDraft(defaultEndingSubtitle);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    loadContent();

    return () => {
      mounted = false;
    };
  }, []);

  const directoryMembers = directoryMembersText
    .split('\n')
    .map((member) => member.trim())
    .filter(Boolean);

  const handleStartEdit = () => {
    setRegulationTitleLine1Draft(regulationTitleLine1);
    setRegulationTitleLine1bDraft(regulationTitleLine1b);
    setRegulationTitleLine2Draft(regulationTitleLine2);
    setRegulationTitleLine3Draft(regulationTitleLine3);
    setDirectoriaTitleDraft(directoriaTitle);
    setEndingTitleDraft(endingTitle);
    setEndingSubtitleDraft(endingSubtitle);
    setRegulationDraft(regulationText);
    setDirectoryMembersDraft(directoryMembersText);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setRegulationTitleLine1Draft(regulationTitleLine1);
    setRegulationTitleLine1bDraft(regulationTitleLine1b);
    setRegulationTitleLine2Draft(regulationTitleLine2);
    setRegulationTitleLine3Draft(regulationTitleLine3);
    setDirectoriaTitleDraft(directoriaTitle);
    setEndingTitleDraft(endingTitle);
    setEndingSubtitleDraft(endingSubtitle);
    setRegulationDraft(regulationText);
    setDirectoryMembersDraft(directoryMembersText);
    setIsEditing(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await Promise.all([
        ApiClient.put('/content/rules_title_line_1', { value: regulationTitleLine1Draft }),
        ApiClient.put('/content/rules_title_line_1b', { value: regulationTitleLine1bDraft }),
        ApiClient.put('/content/rules_title_line_2', { value: regulationTitleLine2Draft }),
        ApiClient.put('/content/rules_title_line_3', { value: regulationTitleLine3Draft }),
        ApiClient.put('/content/rules_directoria_title', { value: directoriaTitleDraft }),
        ApiClient.put('/content/rules_ending_title', { value: endingTitleDraft }),
        ApiClient.put('/content/rules_ending_subtitle', { value: endingSubtitleDraft }),
        ApiClient.put('/content/rules_text', { value: regulationDraft }),
        ApiClient.put('/content/rules_directory_members', { value: directoryMembersDraft }),
      ]);

      setRegulationTitleLine1(regulationTitleLine1Draft);
      setRegulationTitleLine1b(regulationTitleLine1bDraft);
      setRegulationTitleLine2(regulationTitleLine2Draft);
      setRegulationTitleLine3(regulationTitleLine3Draft);
      setDirectoriaTitle(directoriaTitleDraft);
      setEndingTitle(endingTitleDraft);
      setEndingSubtitle(endingSubtitleDraft);
      setRegulationText(regulationDraft);
      setDirectoryMembersText(directoryMembersDraft);
      setIsEditing(false);
      setFeedbackMessage('Regulamento atualizado com sucesso.');
    } catch (error: any) {
      setFeedbackMessage(error?.message || 'Não foi possível salvar o regulamento.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderRegulation = () => {
    const lines = regulationText.split('\n');
    return lines.map((line, index) => {
      let marginLeft = 0;
      let displayLine = line;

      // Detecta indentação baseada nos padrões
      if (line.match(/^\s*(I\s–|II\s|III\s|IV\s|P\.\s)/)) {
        // Cargos Roman-numeral alignados com ordinais
        marginLeft = 20;
        displayLine = line.trim();
      } else if (line.match(/^\s*(a\)|b\)|c\))/)) {
        // Subitens de letras (mais indentados)
        marginLeft = 40;
        displayLine = line.trim();
      } else if (line.match(/^\s+(1º|2º|3º|4º|5º|6°|3°|1°|2°)/)) {
        // Números ordinais
        marginLeft = 20;
        displayLine = line.trim();
      } else if (line.match(/^\s+/)) {
        displayLine = line.trim();
      }

      const isBoldLine = line.includes('Nosso caráter é o resultado da nossa conduta');

      return (
        <Text
          key={index}
          style={{
            fontSize: 14,
            color: Colors.text,
            lineHeight: 22,
            textAlign: 'justify',
            marginLeft: marginLeft,
            marginBottom: line.trim() === '' ? 8 : 0,
            fontWeight: isBoldLine ? 'bold' : 'normal',
          }}
        >
          {displayLine}
        </Text>
      );
    });
  };

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.text,
            }}>
              Regulamento
            </Text>
          </View>

          {user?.isAdmin && !isEditing && (
            <TouchableOpacity
              onPress={handleStartEdit}
              style={{
                backgroundColor: Colors.primary,
                borderRadius: 20,
                width: 40,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="pencil" size={20} color={Colors.background} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {isLoading ? (
            <View>
              <Card style={{ marginBottom: 16 }}>
                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                  <Skeleton width={80} height={80} style={{ borderRadius: 40, marginBottom: 12 }} />
                  <Skeleton width={150} height={24} style={{ marginBottom: 8 }} />
                  <Skeleton width={200} height={16} />
                </View>
                <Skeleton width="100%" height={60} />
              </Card>
              {[...Array(5)].map((_, i) => (
                <Card key={i} style={{ marginBottom: 16 }}>
                  <Skeleton width={200} height={16} style={{ marginBottom: 12 }} />
                  <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
                  <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
                  <Skeleton width="80%" height={14} />
                </Card>
              ))}
            </View>
          ) : (
            <Card style={{ marginBottom: 16 }}>
              {!isEditing && (
                <>
                  <Text style={{
                    fontSize: 20,
                    fontWeight: 'bold',
                    color: Colors.text,
                    textAlign: 'center',
                    marginBottom: 6,
                  }}>
                    {regulationTitleLine1}
                  </Text>

                  <Text style={{
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: Colors.text,
                    textAlign: 'center',
                    marginBottom: 6,
                  }}>
                    {regulationTitleLine1b}
                  </Text>

                  <Text style={{
                    fontSize: 14,
                    fontWeight: '700',
                    color: Colors.primary,
                    textAlign: 'center',
                    marginBottom: 10,
                  }}>
                    {regulationTitleLine2}
                  </Text>

                  <Text style={{
                    fontSize: 18,
                    fontWeight: 'bold',
                    color: Colors.text,
                    textAlign: 'center',
                    marginBottom: 16,
                  }}>
                    {regulationTitleLine3}
                  </Text>

                  <Text style={{
                    fontSize: 14,
                    fontWeight: 'bold',
                    color: Colors.text,
                    marginBottom: 12,
                  }}>
                    {directoriaTitle}
                  </Text>
                </>
              )}

              {isEditing ? (
                <View>
                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Título - linha 1
                  </Text>
                  <TextInput
                    value={regulationTitleLine1Draft}
                    onChangeText={setRegulationTitleLine1Draft}
                    placeholder="Digite a linha 1"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Título - linha 2
                  </Text>
                  <TextInput
                    value={regulationTitleLine1bDraft}
                    onChangeText={setRegulationTitleLine1bDraft}
                    placeholder="Digite a linha 2"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Subtítulo - linha 1
                  </Text>
                  <TextInput
                    value={regulationTitleLine2Draft}
                    onChangeText={setRegulationTitleLine2Draft}
                    placeholder="Digite o subtítulo linha 1"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Subtítulo - linha 2
                  </Text>
                  <TextInput
                    value={regulationTitleLine3Draft}
                    onChangeText={setRegulationTitleLine3Draft}
                    placeholder="Digite o subtítulo linha 2"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Título da diretoria
                  </Text>
                  <TextInput
                    value={directoriaTitleDraft}
                    onChangeText={setDirectoriaTitleDraft}
                    placeholder="Digite o título da diretoria"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Diretoria (um membro por linha):
                  </Text>
                  <TextInput
                    value={directoryMembersDraft}
                    onChangeText={setDirectoryMembersDraft}
                    multiline
                    textAlignVertical="top"
                    placeholder="Ex.: Nome (Cargo)"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      minHeight: 140,
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      lineHeight: 22,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Texto do regulamento:
                  </Text>
                  <TextInput
                    value={regulationDraft}
                    onChangeText={setRegulationDraft}
                    multiline
                    textAlignVertical="top"
                    placeholder="Digite o regulamento"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      minHeight: 420,
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      lineHeight: 22,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Título final
                  </Text>
                  <TextInput
                    value={endingTitleDraft}
                    onChangeText={setEndingTitleDraft}
                    placeholder="Digite o título final"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  />

                  <Text style={{
                    fontSize: 13,
                    color: Colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    Subtítulo final
                  </Text>
                  <TextInput
                    value={endingSubtitleDraft}
                    onChangeText={setEndingSubtitleDraft}
                    placeholder="Digite o subtítulo final"
                    placeholderTextColor={Colors.textSecondary}
                    style={{
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 12,
                      padding: 12,
                      color: Colors.text,
                      backgroundColor: Colors.surface,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  />

                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                    <Button
                      title="Cancelar"
                      variant="outline"
                      onPress={handleCancelEdit}
                      style={{ flex: 1 }}
                      disabled={isSaving}
                    />
                    <Button
                      title="Salvar"
                      onPress={handleSave}
                      style={{ flex: 1 }}
                      loading={isSaving}
                      disabled={isSaving}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <View style={{ marginBottom: 16 }}>
                    {directoryMembers.map((member, index) => (
                      <Text key={index} style={{
                        fontSize: 13,
                        color: Colors.text,
                        marginBottom: 6,
                      }}>
                        • {member}
                      </Text>
                    ))}
                  </View>

                  <View>
                    {renderRegulation()}
                  </View>
                </>
              )}

              {!isEditing && (
                <>
                  <View style={{ marginTop: 24, marginBottom: 16 }}>
                    <Text style={{
                      fontSize: 13,
                      color: Colors.text,
                      marginBottom: 12,
                      fontStyle: 'italic',
                    }}>
                      À comissão.
                    </Text>

                    {directoryMembers.map((member, index) => (
                      <Text key={index} style={{
                        fontSize: 13,
                        color: Colors.text,
                        marginBottom: 6,
                      }}>
                        {member}
                      </Text>
                    ))}
                  </View>

                  <Text style={{
                    fontSize: 18,
                    fontWeight: 'bold',
                    color: Colors.text,
                    textAlign: 'center',
                    marginBottom: 6,
                  }}>
                    {endingTitle}
                  </Text>

                  <Text style={{
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: Colors.text,
                    textAlign: 'center',
                  }}>
                    {endingSubtitle}
                  </Text>
                </>
              )}
            </Card>
          )}
        </ScrollView>
      </View>

      <Dialog
        visible={!!feedbackMessage}
        title="Regulamento"
        message={feedbackMessage ?? ''}
        variant="info"
        singleButton
        onConfirm={() => setFeedbackMessage(null)}
        onCancel={() => setFeedbackMessage(null)}
      />
    </>
  );
}
