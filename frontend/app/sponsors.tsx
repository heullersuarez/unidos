import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useApp, SponsorsData } from '@/contexts/AppContext';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';

const SPONSOR_LEVELS: { key: keyof SponsorsData; label: string; color: string }[] = [
  { key: 'master',   label: 'Master',   color: '#FF4500' },
  { key: 'diamante', label: 'Diamante', color: '#B9F2FF' },
  { key: 'platina',  label: 'Platina',  color: '#E5E4E2' },
  { key: 'ouro',     label: 'Ouro',     color: '#FFD700' },
  { key: 'prata',    label: 'Prata',    color: '#C0C0C0' },
  { key: 'bronze',   label: 'Bronze',   color: '#CD7F32' },
];

export default function SponsorsScreen() {
  const { user, sponsors, updateSponsor } = useApp();
  const [saving, setSaving] = useState<keyof SponsorsData | null>(null);
  const [removeDialog, setRemoveDialog] = useState<{ visible: boolean; level: keyof SponsorsData | null }>({ visible: false, level: null });
  const [errorDialog, setErrorDialog] = useState(false);

  if (!user?.isAdmin) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 18, color: Colors.text }}>Acesso negado</Text>
      </View>
    );
  }

  const pickImage = async (level: keyof SponsorsData) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorDialog(true);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    setSaving(level);
    try {
      const compressed = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 400 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.PNG, base64: true },
      );
      const dataUrl = `data:image/png;base64,${compressed.base64}`;
      await updateSponsor(level, dataUrl);
    } catch {
      setErrorDialog(true);
    } finally {
      setSaving(null);
    }
  };

  const removeImage = (level: keyof SponsorsData) => {
    setRemoveDialog({ visible: true, level });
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
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.text }}>
            Patrocinadores
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          <Text style={{ color: Colors.textSecondary, fontSize: 13, marginBottom: 16, textAlign: 'center' }}>
            As logos dos patrocinadores aparecerão na tela de carregamento do app.
          </Text>

          {SPONSOR_LEVELS.map(({ key, label, color }) => {
            const image = sponsors[key];
            const isLoading = saving === key;

            return (
              <Card key={key} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: color,
                    marginRight: 8,
                  }} />
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.text }}>
                    {label}
                  </Text>
                </View>

                {image ? (
                  <View style={{ alignItems: 'center', marginBottom: 12 }}>
                    <Image
                      source={{ uri: image }}
                      style={{ width: 120, height: 80, resizeMode: 'contain', borderRadius: 4 }}
                    />
                  </View>
                ) : (
                  <View style={{
                    width: '100%',
                    height: 80,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderStyle: 'dashed',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}>
                    <Ionicons name="image-outline" size={28} color={Colors.textSecondary} />
                    <Text style={{ color: Colors.textSecondary, fontSize: 12, marginTop: 4 }}>Sem imagem</Text>
                  </View>
                )}

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => pickImage(key)}
                    disabled={isLoading}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: Colors.primary,
                      borderRadius: 8,
                      paddingVertical: 10,
                      opacity: isLoading ? 0.6 : 1,
                    }}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="image-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
                        <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
                          {image ? 'Alterar foto' : 'Selecionar foto'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  {image && !isLoading && (
                    <TouchableOpacity
                      onPress={() => removeImage(key)}
                      style={{
                        width: 42,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#FF3B30',
                        borderRadius: 8,
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color="#fff" />
                    </TouchableOpacity>
                  )}
                </View>
              </Card>
            );
          })}
        </ScrollView>
      </View>
      <Dialog
        visible={removeDialog.visible}
        title="Remover patrocinador"
        message={`Deseja remover a imagem do patrocinador ${removeDialog.level}?`}
        variant="destructive"
        confirmText="Remover"
        cancelText="Cancelar"
        onCancel={() => setRemoveDialog({ visible: false, level: null })}
        onConfirm={async () => {
          const level = removeDialog.level;
          setRemoveDialog({ visible: false, level: null });
          if (!level) return;
          setSaving(level);
          try {
            await updateSponsor(level, null);
          } catch {
            setErrorDialog(true);
          } finally {
            setSaving(null);
          }
        }}
      />
      <Dialog
        visible={errorDialog}
        title="Erro"
        message="Não foi possível realizar a operação."
        variant="destructive"
        singleButton
        onConfirm={() => setErrorDialog(false)}
        onCancel={() => setErrorDialog(false)}
      />
    </>
  );
}
