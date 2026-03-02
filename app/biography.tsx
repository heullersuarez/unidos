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
            Nossa história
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
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: Colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
                shadowColor: Colors.primary,
                shadowOffset: {
                  width: 0,
                  height: 0,
                },
                shadowOpacity: 0.3,
                shadowRadius: 10,
                elevation: 8,
              }}>
                <Text style={{
                  fontSize: 40,
                  fontWeight: 'bold',
                  color: Colors.background,
                }}>
                  U
                </Text>
              </View>
              
              <Text style={{
                fontSize: 28,
                fontWeight: 'bold',
                color: Colors.text,
                marginBottom: 8,
                textAlign: 'center',
              }}>
                Unidos FC
              </Text>
              
              <Text style={{
                fontSize: 16,
                color: Colors.primary,
                textAlign: 'center',
                fontWeight: '600',
              }}>
                "Juntos somos mais fortes"
              </Text>
            </View>

            <Text style={{
              fontSize: 16,
              color: Colors.text,
              textAlign: 'center',
              lineHeight: 24,
              marginBottom: 16,
            }}>
              O Unidos FC é mais que um time de futebol - somos uma família unida pela paixão pelo esporte 
              e pelos valores de companheirismo, respeito e dedicação.
            </Text>

            <Text style={{
              fontSize: 14,
              color: Colors.textSecondary,
              textAlign: 'center',
              lineHeight: 20,
            }}>
              Fundado em 2020, nosso time nasceu do sonho de criar um ambiente onde amigos pudessem 
              se divertir, competir e crescer juntos através do futebol.
            </Text>
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.primary,
              marginBottom: 16,
              textAlign: 'center',
            }}>
              Nossa Trajetória
            </Text>

            {milestones.map((milestone, index) => (
              <View key={index} style={{ marginBottom: 16 }}>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 8,
                }}>
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: Colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: 'bold',
                      color: Colors.background,
                    }}>
                      {milestone.year}
                    </Text>
                  </View>
                  
                  <Text style={{
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: Colors.text,
                    flex: 1,
                  }}>
                    {milestone.title}
                  </Text>
                </View>
                
                <Text style={{
                  fontSize: 14,
                  color: Colors.textSecondary,
                  lineHeight: 20,
                  marginLeft: 44,
                }}>
                  {milestone.description}
                </Text>
              </View>
            ))}
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: Colors.primary,
              marginBottom: 16,
              textAlign: 'center',
            }}>
              Nossos Valores
            </Text>

            {values.map((value, index) => (
              <View key={index} style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                marginBottom: 16,
                paddingBottom: 16,
                borderBottomWidth: index < values.length - 1 ? 1 : 0,
                borderBottomColor: Colors.border,
              }}>
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: Colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                  borderWidth: 2,
                  borderColor: Colors.primary,
                }}>
                  <Ionicons name={value.icon as any} size={24} color={Colors.primary} />
                </View>
                
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: Colors.text,
                    marginBottom: 4,
                  }}>
                    {value.title}
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: Colors.textSecondary,
                    lineHeight: 20,
                  }}>
                    {value.description}
                  </Text>
                </View>
              </View>
            ))}
          </Card>

          <Card style={{ backgroundColor: Colors.surface }}>
            <View style={{ alignItems: 'center' }}>
              <Ionicons name="star" size={32} color={Colors.primary} />
              <Text style={{
                fontSize: 18,
                fontWeight: 'bold',
                color: Colors.text,
                marginTop: 8,
                marginBottom: 8,
                textAlign: 'center',
              }}>
                Faça Parte da Nossa História
              </Text>
              <Text style={{
                fontSize: 14,
                color: Colors.textSecondary,
                textAlign: 'center',
                lineHeight: 20,
              }}>
                Cada jogador que veste a camisa do Unidos FC contribui para escrever nossa história. 
                Juntos, continuamos construindo um legado de amizade, esporte e conquistas.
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
