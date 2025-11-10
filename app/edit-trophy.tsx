import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, TextInput, Image, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import * as ImagePicker from 'expo-image-picker';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Dialog from '@/components/ui/Dialog';

export default function EditTrophyScreen() {
  const { trophyId } = useLocalSearchParams<{ trophyId: string }>();
  const { user, trophies, updateTrophy } = useApp();
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [hasPoints, setHasPoints] = useState(false);
  const [points, setPoints] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  const trophy = trophies.find(t => t.id === trophyId);

  useEffect(() => {
    if (trophy) {
      setName(trophy.name);
      setImageUrl(trophy.imageUrl);
      setHasPoints(trophy.hasPoints);
      setPoints(trophy.points.toString());
    }
  }, [trophy]);

  if (!user?.isAdmin || !trophyId || !trophy) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 18, color: Colors.text }}>Acesso negado ou taça não encontrada</Text>
      </View>
    );
  }

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permissão', 'É necessária permissão para acessar a galeria de fotos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUrl(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'O nome da taça é obrigatório.');
      return;
    }

    if (!imageUrl.trim()) {
      Alert.alert('Erro', 'A foto da taça é obrigatória.');
      return;
    }

    if (hasPoints && (!points.trim() || isNaN(Number(points)) || Number(points) <= 0)) {
      Alert.alert('Erro', 'Digite um valor válido para os pontos.');
      return;
    }

    setLoading(true);
    try {
      await updateTrophy(trophyId, {
        name: name.trim(),
        imageUrl: imageUrl.trim(),
        hasPoints,
        points: hasPoints ? Number(points) : 0,
      });
      
      setShowSuccessDialog(true);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar a taça.');
    } finally {
      setLoading(false);
    }
  };

  const handleSuccess = () => {
    setShowSuccessDialog(false);
    router.back();
  };

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        {/* Header */}
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Editar Taça
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          <Card style={{ padding: 16, marginBottom: 16 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 16,
            }}>
              Informações da Taça
            </Text>

            {/* Photo */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: Colors.text,
                marginBottom: 8,
              }}>
                Foto da Taça *
              </Text>
              
              <TouchableOpacity
                onPress={pickImage}
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: 60,
                  backgroundColor: Colors.surface,
                  alignSelf: 'center',
                  marginBottom: 8,
                  overflow: 'hidden',
                  borderWidth: 2,
                  borderColor: imageUrl ? Colors.primary : Colors.border,
                  borderStyle: 'dashed',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {imageUrl ? (
                  <Image
                    source={{ uri: imageUrl }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Ionicons name="camera" size={32} color={Colors.textMuted} />
                    <Text style={{
                      fontSize: 12,
                      color: Colors.textMuted,
                      textAlign: 'center',
                      marginTop: 4,
                    }}>
                      Tocar para{'\n'}adicionar foto
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Name */}
            <Input
              label="Nome da Taça *"
              value={name}
              onChangeText={setName}
              placeholder="Ex: Melhor Jogador do Ano"
              style={{ marginBottom: 16 }}
            />

            {/* Points checkbox */}
            <TouchableOpacity
              onPress={() => setHasPoints(!hasPoints)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: hasPoints ? 16 : 0,
              }}
            >
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                borderWidth: 2,
                borderColor: hasPoints ? Colors.primary : Colors.border,
                backgroundColor: hasPoints ? Colors.primary : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                {hasPoints && (
                  <Ionicons name="checkmark" size={14} color={Colors.background} />
                )}
              </View>
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: Colors.text,
              }}>
                Esta taça dá pontos no ranking
              </Text>
            </TouchableOpacity>

            {/* Points input */}
            {hasPoints && (
              <Input
                label="Pontos no Ranking *"
                value={points}
                onChangeText={setPoints}
                placeholder="Ex: 10"
                keyboardType="numeric"
              />
            )}
          </Card>

          <Button
            title="Salvar Alterações"
            onPress={handleSubmit}
            loading={loading}
            disabled={loading}
          />

          <Dialog
            visible={showSuccessDialog}
            title="Sucesso!"
            message="Taça atualizada com sucesso."
            variant="success"
            singleButton
            confirmText="OK"
            onConfirm={handleSuccess}
          />
        </ScrollView>
      </View>
    </>
  );
}
