import React, { useState, useCallback, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, AllergenKey } from '../types';
import { findProductByName } from '../data/products';
import { getAllergenLabel } from '../data/allergens';
import { scanProduct } from '../utils/allergenChecker';
import type { ScanResult } from '../types';
import { ROOT_STORAGE_KEY } from '../constants/storage';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const TEST_PRODUCTS = [
  { label: 'Скан: Молочный шоколад', name: 'Молочный шоколад' },
  { label: 'Скан: Яблочный сок', name: 'Яблочный сок' },
  { label: 'Скан: Печенье', name: 'Овсяное печенье' },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string; text: string }> = {
  safe: { color: '#10B981', bg: '#ECFDF5', text: 'БЕЗОПАСНО ДЛЯ ВАС' },
  danger: { color: '#EF4444', bg: '#FEF2F2', text: 'ОПАСНО: содержит ' },
  trace: { color: '#F59E0B', bg: '#FFFBEB', text: 'ВОЗМОЖНЫ СЛЕДЫ: ' },
};

export default function ScannerScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [profile, setProfile] = useState<{
    selectedAllergens: AllergenKey[];
    updatedAt: string;
  } | null>(null);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const expandAnim = useRef(new Animated.Value(0)).current;

  const handleReset = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(ROOT_STORAGE_KEY);
    } catch {
      // ignore
    }
    navigation.replace('Splash');
  }, [navigation]);

  const loadProfile = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(ROOT_STORAGE_KEY);
      if (raw) setProfile(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const handleScan = useCallback(
    (productName: string) => {
      const product = findProductByName(productName);
      if (!product) return;
      const selected = profile?.selectedAllergens ?? [];
      const result = scanProduct(product, selected);
      setScanResult(result);
      setIsExpanded(false);
      expandAnim.setValue(0);
    },
    [profile, expandAnim],
  );

  const handleToggleDetails = useCallback(() => {
    setIsExpanded((prev) => {
      const next = !prev;
      Animated.timing(expandAnim, {
        toValue: next ? 1 : 0,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
      return next;
    });
  }, [expandAnim]);

  React.useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const matchedLabels = scanResult?.matchedAllergens.map(getAllergenLabel).join(', ') ?? '';
  const traceLabels = scanResult?.matchedTraceAllergens.map(getAllergenLabel).join(', ') ?? '';
  const cfg = scanResult ? STATUS_CONFIG[scanResult.status] : STATUS_CONFIG.safe;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.settingsButton}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('AllergenProfile')}
        >
          <Text style={styles.settingsText}>⚙</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.resetButton}
          activeOpacity={0.8}
          onPress={handleReset}
        >
          <Text style={styles.resetText}>Сбросить обучение</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.camera}>
        <View style={styles.hint}>
          <Text style={styles.hintText}>Наведите камеру на упаковку</Text>
        </View>
        <View style={styles.centerFrame} />
      </View>

      {scanResult && (
        <View style={styles.cardContainer}>
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
                <Text style={[styles.badgeText, { color: cfg.color }]}>
                  {scanResult.status === 'safe'
                    ? cfg.text
                    : cfg.text + (matchedLabels || traceLabels)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setScanResult(null)}
                style={styles.closeBtn}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.productName}>{scanResult.product?.name}</Text>


            <TouchableOpacity
              style={styles.detailsButton}
              activeOpacity={0.85}
              onPress={handleToggleDetails}
            >
              <Text style={styles.detailsButtonText}>
                {isExpanded ? 'Свернуть состав' : 'Подробнее'}
              </Text>
            </TouchableOpacity>

            {isExpanded && (
              <View style={styles.detailsPanel}>
                <View style={styles.warningBox}>
                  <Text style={styles.warningTitle}>
                    {scanResult.status === 'safe'
                      ? 'В составе не обнаружены ваши аллергены'
                      : scanResult.status === 'danger'
                        ? 'Обнаружены аллергены, на которые у вас аллергия'
                        : 'Возможны следы аллергенов'}
                  </Text>
                </View>
                <Text style={styles.ingredientsTitle}>Полный состав:</Text>
                <Text style={styles.ingredients}>
                  {scanResult.product?.ingredients}
                </Text>
                <Text style={styles.matchedTitle}>
                  Найденные вхождения: {matchedLabels || traceLabels || '—'}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      <View style={styles.testPanel}>
        <Text style={styles.testPanelTitle}>Тестовое сканирование</Text>
        <View style={styles.testButtons}>
          {TEST_PRODUCTS.map((p) => (
            <TouchableOpacity
              key={p.label}
              style={styles.testButton}
              activeOpacity={0.8}
              onPress={() => handleScan(p.name)}
            >
              <Text style={styles.testButtonText}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    position: 'absolute',
    top: 44,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
  },
  settingsButton: {
    width: 44,
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsText: {
    color: '#FFFFFF',
    fontSize: 22,
  },
  resetButton: {
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  camera: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111827',
    paddingBottom: 140,
  },
  hint: {
    position: 'absolute',
    top: 104,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  hintText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
  },
  centerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#10B981',
    borderRadius: 24,
  },
  cardContainer: {
    position: 'absolute',
    bottom: 215,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 15,
  },
  card: {
    width: width - 36,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
  },
  cardTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexShrink: 1,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  closeBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
  productName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 14,
  },
  detailsButton: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  detailsButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  detailsPanel: {
    width: '100%',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  warningBox: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  warningTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  ingredientsTitle: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
marginBottom: 4,
textTransform: 'uppercase',
},
ingredients: {
color: '#F1F5F9',
fontSize: 13.5,
lineHeight: 19,
},
matchedTitle: {
color: '#94A3B8',
fontSize: 13,
fontWeight: '600',
marginTop: 10,
},
testPanel: {
position: 'absolute',
bottom: 0,
left: 0,
right: 0,
backgroundColor: '#FFFFFF',
paddingTop: 16,
paddingHorizontal: 20,
paddingBottom: 32,
borderTopLeftRadius: 24,
borderTopRightRadius: 24,
elevation: 12,
zIndex: 10,
},
testPanelTitle: {
fontSize: 14,
fontWeight: '600',
color: '#64748B',
marginBottom: 14,
},
testButtons: {
flexDirection: 'row',
gap: 10,
flexWrap: 'wrap',
justifyContent: 'center',
},
testButton: {
backgroundColor: '#F8FAFC',
borderRadius: 12,
paddingVertical: 11,
paddingHorizontal: 14,
width: (width - 50) / 2,
alignItems: 'center',
borderWidth: 1,
borderColor: '#E2E8F0',
},
testButtonText: {
fontSize: 13,
fontWeight: '600',
color: '#0F172A',
textAlign: 'center',
},
});
