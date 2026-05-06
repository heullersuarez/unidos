import React, { useState, useEffect, useRef } from 'react';
import { ScrollView, View, Text, TouchableOpacity, TextInput, Image, Alert, Animated } from 'react-native';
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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1500),
      Animated.timing(successOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => { setSuccessMessage(null); onDone?.(); });
  };

  const [errors, setErrors] = useState({
    name: '',
    image: '',
    points: '',
  });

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
      // Clear image error when image is selected
      if (errors.image) {
        setErrors(prev => ({ ...prev, image: '' }));
      }
    }
  };

  const handleSubmit = async () => {
    // Reset errors
    setErrors({
      name: '',
      image: '',
      points: '',
    });

    // Validate fields
    let hasError = false;
    const newErrors = { name: '', image: '', points: '' };

    if (!name.trim()) {
      newErrors.name = 'Digite o nome da taça';
      hasError = true;
    }

    if (!imageUrl.trim()) {
      newErrors.image = 'Adicione a foto da taça';
      hasError = true;
    }

    if (hasPoints && (!points.trim() || isNaN(Number(points)) || Number(points) <= 0)) {
      newErrors.points = 'Digite um valor válido para os pontos.';
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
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
      
      router.replace({ pathname: '/trophies', params: { success: 'Taça atualizada com sucesso!' } });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar a taça.');
    } finally {
      setLoading(false);
    }
  };

  const handleSuccess = () => {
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
            Editar taça
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          <Card style={{ padding: 16, marginBottom: 16 }}>
            {/* Photo */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: Colors.text,
                marginBottom: 8,
              }}>
                Foto *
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
                  borderColor: errors.image ? '#EF4444' : (imageUrl ? Colors.primary : Colors.border),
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
              {errors.image ? (
                <Text style={{
                  fontSize: 12,
                  color: '#EF4444',
                  textAlign: 'center',
                  marginTop: 4,
                }}>
                  {errors.image}
                </Text>
              ) : null}
            </View>

            {/* Name */}
            <Input
              label="Nome *"
              value={name}
              onChangeText={(text) => {
                setName(text);
                // Clear name error when user types
                if (errors.name && text.trim()) {
                  setErrors(prev => ({ ...prev, name: '' }));
                }
              }}
              placeholder="Digite o nome"
              error={errors.name}
              containerStyle={{ marginBottom: 16 }}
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
                label="Pontos no ranking *"
                value={points}
                onChangeText={(text) => {
                  setPoints(text);
                  // Clear points error when user types valid number
                  if (errors.points && text.trim() && !isNaN(Number(text)) && Number(text) > 0) {
                    setErrors(prev => ({ ...prev, points: '' }));
                  }
                }}
                placeholder="10"
                keyboardType="numeric"
                error={errors.points}
              />
            )}
          </Card>

          <Button
            title="Salvar alterações"
            onPress={handleSubmit}
            loading={loading}
            disabled={loading}
          />
        </ScrollView>
      </View>

      {/* Success Toast */}
      {successMessage && (
        <Animated.View
          style={{
            position: 'absolute',
            bottom: 32,
            left: 16,
            right: 16,
            backgroundColor: '#22c55e',
            borderRadius: 12,
            paddingVertical: 14,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: successOpacity,
          }}
        >
          <Ionicons name="checkmark-circle" size={22} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 }}>{successMessage}</Text>
        </Animated.View>
      )}
    </>
  );
}
