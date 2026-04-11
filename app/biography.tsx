import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import { Skeleton } from '@/components/Skeleton';

export default function BiographyScreen() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simula o carregamento de biografia (que é estática)
    setTimeout(() => setIsLoading(false), 300);
  }, []);

  const milestones = [
    {
      year: "2020",
      title: "Fundação do Unidos FC",
      description: "O time foi fundado por um grupo de amigos apaixonados por futebol, com o objetivo de criar um ambiente familiar e competitivo."
    },
    {
      year: "2021",
      title: "Primeira Temporada",
      description: "Primeira participação em campeonatos locais. Apesar das dificuldades iniciais, o time mostrou garra e determinação."
    },
    {
      year: "2022",
      title: "Crescimento e Organização",
      description: "Implementação de um sistema de gestão mais profissional, com controle financeiro e ranking de jogadores."
    },
    {
      year: "2023",
      title: "Conquistas Importantes",
      description: "Primeiro título em campeonato amador e consolidação como um dos times mais respeitados da região."
    },
    {
      year: "2024",
      title: "Era Digital",
      description: "Lançamento do aplicativo Unidos FC para modernizar a gestão do time e melhorar a comunicação entre os jogadores."
    }
  ];

  const values = [
    {
      icon: "people",
      title: "União",
      description: "Acreditamos que a força do time vem da união entre os jogadores, tanto dentro quanto fora de campo."
    },
    {
      icon: "trophy",
      title: "Excelência",
      description: "Buscamos sempre dar o nosso melhor, seja nos treinos, nos jogos ou na vida pessoal."
    },
    {
      icon: "heart",
      title: "Paixão",
      description: "O amor pelo futebol e pelo time é o que nos move e nos mantém unidos em todos os momentos."
    },
    {
      icon: "handshake",
      title: "Respeito",
      description: "Respeitamos adversários, companheiros, árbitros e todas as pessoas envolvidas no esporte."
    }
  ];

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
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Biografia
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {isLoading ? (
            <View>
              <Card style={{ marginBottom: 16 }}>
                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                  <Skeleton width={100} height={100} style={{ borderRadius: 50, marginBottom: 16 }} />
                  <Skeleton width={150} height={28} style={{ marginBottom: 8 }} />
                  <Skeleton width={200} height={16} />
                </View>
                <Skeleton width="100%" height={60} style={{ marginBottom: 16 }} />
                <Skeleton width="100%" height={40} />
              </Card>
              <Card style={{ marginBottom: 16 }}>
                <Skeleton width={180} height={20} style={{ marginBottom: 16 }} />
                {[...Array(3)].map((_, i) => (
                  <View key={i} style={{ marginBottom: 16 }}>
                    <Skeleton width={60} height={32} style={{ borderRadius: 16, marginBottom: 8 }} />
                    <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
                    <Skeleton width="90%" height={14} />
                  </View>
                ))}
              </Card>
              <Card>
                <Skeleton width={180} height={20} style={{ marginBottom: 16 }} />
                {[...Array(2)].map((_, i) => (
                  <View key={i} style={{ marginBottom: 16 }}>
                    <Skeleton width={48} height={48} style={{ borderRadius: 24, marginBottom: 8 }} />
                    <Skeleton width={120} height={16} style={{ marginBottom: 8 }} />
                    <Skeleton width="100%" height={40} />
                  </View>
                ))}
              </Card>
            </View>
          ) : (
            <>
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 28,
              fontWeight: 'bold',
              color: Colors.text,
              marginBottom: 8,
              textAlign: 'center',
            }}>
              UNIDOS FUTEBOL CLUBE
            </Text>

            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: Colors.primary,
              marginBottom: 16,
              textAlign: 'center',
            }}>
              Histórico Oficial
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}O Unidos Futebol Clube foi fundado no ano de 1991, a partir de um convite realizado pela equipe da antiga AutoGerman aos atletas que treinavam na Associação Atlética Banco do Brasil (AABB). Após a aceitação, em maio de 1991, a equipe passou a adotar oficialmente a denominação Unidos Futebol Clube, iniciando suas atividades no Campo do Gauchão.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Após aproximadamente um ano de treinamentos, a equipe precisou deixar o local em razão de desentendimentos. Em 2 de julho de 1991, o clube transferiu suas atividades para o Campo da Batata, situado às margens da Rodovia Fernão Dias. Nesse período, o Unidos enfrentou diversas dificuldades para manter suas atividades, agravadas pelo falecimento de um de seus integrantes, o saudoso "Ninho", fato que contribuiu para a falta de manutenção e consequente deterioração do campo.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}No ano de 2000, sob a presidência do Sr. Ademir Martins (Ademir do Bar), o clube deu um importante passo em sua reestruturação. Por meio de articulação com os Srs. Chiquinho Firmino e Cláudio Carimbá, foi viabilizada a utilização do campo da cooperativa, mediante autorização do então presidente da Coopervass, Sr. Eduardo Meirelles. A partir desse momento, instituiu-se uma contribuição mensal entre os atletas, destinada à manutenção do campo, aquisição de uniformes e demais necessidades do clube.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Ainda nesse processo de fortalecimento, o Unidos Futebol Clube realizou uma fusão com a equipe do Orlando Cabeleireiro, ampliando seu quadro de atletas e garantindo maior continuidade aos treinamentos. Com o passar dos anos e a extinção de outras equipes da região, como os times da Vargem e da Vigor, o Unidos consolidou-se como uma das principais equipes locais.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Ao longo de sua trajetória, o clube participou de diversos amistosos e competições, representando sua comunidade em cidades como São José dos Campos (SP), Jundiai (SP), São Lourenço (MG) e Nazaré Paulista (SP), entre outras. Estima-se que, desde sua fundação até o ano de 2018, mais de 180 atletas tenham vestido a camisa do Unidos Futebol Clube.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}No final de 2015, o clube passou por uma importante mudança administrativa, com a renúncia do então presidente Ademir Martins, após anos de dedicação à instituição. Na eleição realizada na sequência, concorreram os atletas Mauro, Nival, Luizão, Jucão, Marcinho e Juliano, sendo eleito, por maioria de votos, o Sr. Mauro.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Em sua gestão, Mauro nomeou sua diretoria e promoveu mudanças significativas no regulamento interno, instituindo mandato presidencial de um ano, com eleições anuais. Posteriormente, em 2016, o estatuto foi novamente atualizado, ampliando o mandato para dois anos. Na eleição daquele ano, Mauro foi reeleito, tendo como principais concorrentes Claudemir e Zé Galinha.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Durante sua administração, destacou-se a implementação de uma nova dinâmica de treinamentos, com a divisão dos atletas em dois grupos aos domingos pela manhã: veteranos e jogadores mais jovens. Essa organização fortaleceu ainda mais o clube, que passou a contar com um plantel de aproximadamente 80 atletas ativos.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 20,
              textAlign: 'justify',
            }}>
              {"    "}Ao final de 2018, conforme previsto em regulamento, foi realizada nova eleição, com a participação dos candidatos Aguinaldo, Kelvin, Nival e Xarope. Nival foi eleito presidente, assumindo o cargo em janeiro de 2019. Sua gestão iniciou-se com a formação de uma diretoria composta por Vice-Presidente (Mauro), dois tesoureiros (Fernando e Jucão) e dois secretários (Luan e Luizão), dando continuidade ao trabalho de organização e fortalecimento do Unidos Futebol Clube.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}No fim de 2020 ocorreram novas eleições para o mandato 2021/2022, com a inscrição de um único candidato, Nival, que foi reeleito, mantendo os membros de sua diretoria, que posteriormente foi modificada, saindo Mauro e assumindo como Vice Presidente, Fernando e sendo incluído Bruno Cross como tesoureiro.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Em janeiro de 2022, ainda sob a presidência de Nival, ocorreu um marco importante na história do clube: sua formalização como associação esportiva, visando maior organização, independência e ampliação de possibilidades futuras. Participaram da Fundação da Associação, denominados pelo Estatuto como Associados Fundadores, além do Presidente Nival, os diretores de suas respectivas funções: Fernando "Nando", Luan, Juliano, Bruno Cross, Mauro, Jucão e Luizão. Em razão dessa transformação e para adequação à legislação vigente, o mandato presidencial passou a ser trienal, com início em janeiro de 2022. Assim, o mandato do Presidente Nival foi democraticamente estendido até janeiro de 2025.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Neste tempo, também houve modificações na composição da Diretoria do Presidente Nival, que ficou assim definida e se mantém atualmente: Presidente: Nival; Vice Presidente: Juliano; tesoureiros: Bruno Cross e Kellvyn; Conselheiros Fiscal: Jucão e Luizão; e Secretários: Luan e Filipe.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Em janeiro de 2025, foram realizadas novas eleições, com a participação de dois candidatos, dentre eles, Nival, que buscava nova reeeição. Ao final do pleito, Nival foi novamente eleito, permanecendo na presidência, com término do mandato atual previsto para janeiro de 2028.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.text,
              lineHeight: 22,
              marginBottom: 12,
              textAlign: 'justify',
            }}>
              {"    "}Ainda no ano de 2025, em razão de divergências com a diretoria da Coopervass, a associação deixou o campo daquela instituição, onde realizava suas atividades desde o ano de 2000. A partir de então, passou a utilizar o Campo da Água Cumprida, em parceria com a Prefeitura Municipal, local onde permanece até os dias atuais.
            </Text>
          </Card>
            </>
          )}
        </ScrollView>
      </View>
    </>
  );
}
