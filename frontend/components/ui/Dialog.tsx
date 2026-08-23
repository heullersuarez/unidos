import React from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import Colors from '@/constants/Colors';

type Variant = 'default' | 'destructive' | 'success' | 'warning' | 'info';

interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  content?: React.ReactNode;
  variant?: Variant;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  singleButton?: boolean; // if true, show only confirm button (OK)
  actions?: Array<{ label: string; onPress: () => void; variant?: Variant }>; // optional multiple actions
}

const variantColor = (variant: Variant = 'default') => {
  switch (variant) {
    case 'destructive': return Colors.error;
    case 'success': return Colors.success;
    case 'warning': return Colors.warning;
    case 'info': return Colors.info;
    default: return Colors.primary;
  }
};

export default function Dialog({
  visible,
  title,
  message,
  content,
  variant = 'default',
  confirmText = 'OK',
  cancelText = 'Cancelar',
  onConfirm,
  onCancel,
  singleButton = false,
  actions,
}: DialogProps) {
  const accent = variantColor(variant);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={{
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}>
        <View style={{
          width: '100%',
          backgroundColor: Colors.card,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: Colors.border,
          overflow: 'hidden',
        }}>
          <View style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: message ? 1 : 0,
            borderBottomColor: Colors.border,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
            <View style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: accent,
              marginRight: 10,
            }} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text }}>{title}</Text>
          </View>
          {(message || content) ? (
            <View style={{ padding: 16, gap: 12 }}>
              {message ? (
                <Text style={{ fontSize: 14, color: Colors.textSecondary, lineHeight: 20 }}>
                  {message}
                </Text>
              ) : null}
              {content ? (
                <View>
                  {content}
                </View>
              ) : null}
            </View>
          ) : null}
          {actions && actions.length > 0 ? (
            <View style={{ padding: 12, gap: 8 }}>
              {actions.map((action, idx) => {
                const actionColor = variantColor(action.variant ?? 'default');
                return (
                  <TouchableOpacity
                    key={idx}
                    onPress={action.onPress}
                    style={{
                      backgroundColor: action.variant ? actionColor : Colors.surface,
                      borderWidth: action.variant ? 0 : 1,
                      borderColor: Colors.border,
                      paddingVertical: 12,
                      borderRadius: 10,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: action.variant ? Colors.background : Colors.text, fontWeight: action.variant ? '700' : '400' }}>
                      {action.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {onCancel && (
                <TouchableOpacity
                  onPress={onCancel}
                  style={{
                    backgroundColor: Colors.surface,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    paddingVertical: 12,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: Colors.text }}>{cancelText}</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={{
              flexDirection: 'row',
              justifyContent: singleButton ? 'flex-end' : 'space-between',
              padding: 12,
              gap: 8,
            }}>
              {!singleButton && (
                <TouchableOpacity
                  onPress={onCancel}
                  style={{
                    flex: 1,
                    backgroundColor: Colors.surface,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    paddingVertical: 12,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: Colors.text }}>{cancelText}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={onConfirm ?? onCancel}
                style={{
                  flex: 1,
                  backgroundColor: accent,
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: Colors.background, fontWeight: '700' }}>{confirmText}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
