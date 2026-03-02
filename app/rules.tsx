import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import { Skeleton } from '@/components/Skeleton';

export default function RulesScreen() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simula o carregamento de regras (que são estáticas)
    setTimeout(() => setIsLoading(false), 300);
  }, []);

  const rules = [
    {
      title: "1. Participação nos Jogos",
      content: "Todos os jogos são realizados aos domingos. A presença é obrigatória para manter a pontuação no ranking. Faltas sem justificativa podem resultar em penalidades."
    },
    {
      title: "2. Sistema de Pontuação",
      content: "• Presença: +3 pontos\n• Vitória: +3 pontos\n• Empate: +1 ponto\n• Derrota: 0 pontos\n• Gol marcado: +1 ponto\n• Cartão amarelo: -1 ponto\n• Cartão vermelho: -2 pontos\n• Pagamento em dia: +5 pontos"
    },
    {
      title: "3. Mensalidades",
      content: "A mensalidade é de R$ 50,00 e deve ser paga até o dia 5 de cada mês. O pagamento em dia garante +5 pontos no ranking. Atrasos podem resultar em suspensão temporária."
    },
    {
      title: "4. Comportamento",
      content: "Respeito mútuo é fundamental. Discussões excessivas com árbitros, companheiros ou adversários podem resultar em advertências ou suspensões."
    },
    {
      title: "5. Equipamentos",
      content: "Cada jogador deve ter seus próprios equipamentos básicos (chuteira, meião, caneleira). O uniforme oficial será fornecido pelo time."
    },
    {
      title: "6. Escalação",
      content: "A escalação será definida pelo técnico/capitão considerando presença, pontualidade, desempenho e comportamento dos jogadores."
    },
    {
      title: "7. Substituições",
      content: "Todos os jogadores presentes devem ter oportunidade de jogar. As substituições serão feitas de forma justa, considerando o bem-estar do time."
    },
    {
      title: "8. Decisões Administrativas",
      content: "Decisões sobre punições, mudanças de regras ou questões financeiras serão tomadas em conjunto pelos administradores e jogadores."
    },
    {
      title: "9. Comunicação",
      content: "Todas as informações importantes serão comunicadas através do aplicativo Unidos FC. É responsabilidade de cada jogador manter-se atualizado."
    },
    {
      title: "10. Alterações",
      content: "Este regulamento pode ser alterado mediante consenso da maioria dos jogadores ativos. Todas as mudanças serão comunicadas com antecedência."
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
            Regulamento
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
            <>
          <Card style={{ marginBottom: 16 }}>
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: Colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}>
                <Text style={{
                  fontSize: 32,
                  fontWeight: 'bold',
                  color: Colors.background,
                }}>
                  U
                </Text>
              </View>
              
              <Text style={{
                fontSize: 24,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 8,
                textAlign: 'center',
              }}>
                Unidos FC
              </Text>
              
              <Text style={{
                fontSize: 16,
                color: Colors.textSecondary,
                textAlign: 'center',
              }}>
                Regulamento Oficial do Time
              </Text>
            </View>

            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              textAlign: 'center',
              lineHeight: 20,
            }}>
              Este regulamento estabelece as regras e diretrizes para todos os membros do Unidos FC. 
              O cumprimento destas normas é essencial para manter a harmonia e o bom funcionamento do time.
            </Text>
          </Card>

          {rules.map((rule, index) => (
            <Card key={index} style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: 'bold',
                color: Colors.primary,
                marginBottom: 12,
              }}>
                {rule.title}
              </Text>
              
              <Text style={{
                fontSize: 14,
                color: Colors.text,
                lineHeight: 22,
              }}>
                {rule.content}
              </Text>
            </Card>
          ))}

          <Card style={{ backgroundColor: Colors.surface }}>
            <View style={{ alignItems: 'center' }}>
              <Ionicons name="shield-checkmark" size={32} color={Colors.primary} />
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: Colors.text,
                marginTop: 8,
                marginBottom: 8,
                textAlign: 'center',
              }}>
                Compromisso com o Fair Play
              </Text>
              <Text style={{
                fontSize: 14,
                color: Colors.textSecondary,
                textAlign: 'center',
                lineHeight: 20,
              }}>
                O Unidos FC se compromete com os valores do futebol: respeito, 
                fair play, trabalho em equipe e diversão. Juntos somos mais fortes!
              </Text>
            </View>
          </Card>
          </>
          )}
        </ScrollView>
      </View>
    </>
  );
}
