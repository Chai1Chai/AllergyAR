import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
  Linking,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, AllergenKey } from '../types';
import { findProductByName, findProductByOCRText } from '../data/products';
import { getAllergenLabel } from '../data/allergens';
import { scanProduct } from '../utils/allergenChecker';
import type { ScanResult } from '../types';
import { ROOT_STORAGE_KEY } from '../constants/storage';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import TextRecognition, { TextRecognitionScript } from '@react-native-ml-kit/text-recognition';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const TEST_PRODUCTS = [
  { label: 'Скан: Шоколад молочный Babyfox', name: 'Шоколад молочный Babyfox' },
  { label: 'Скан: Самокат» 3,2%', name: 'Самокат» 3,2%' },
  { label: 'Скан: Нектар «ФрутоНяня» Банан с мякотью', name: 'Нектар «ФрутоНяня» Банан с мякотью' },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string; text: string }> = {
  safe: { color: '#10B981', bg: '#ECFDF5', text: 'БЕЗОПАСНО ДЛЯ ВАС' },
  danger: { color: '#EF4444', bg: '#FEF2F2', text: 'ОПАСНО: содержит ' },
  trace: { color: '#F59E0B', bg: '#FFFBEB', text: 'ВОЗМОЖНЫ СЛЕДЫ: ' },
};

export default function ScannerScreen() {
  const navigation = useNavigation<NavigationProp>();
  const isFocused = useIsFocused();
  const [profile, setProfile] = useState<{
    selectedAllergens: AllergenKey[];
    updatedAt: string;
  } | null>(null);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showTestPanel, setShowTestPanel] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [debugText, setDebugText] = useState<string>('Инициализация...');
  const expandAnim = useRef(new Animated.Value(0)).current;
  const cameraRef = useRef<Camera>(null);
  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);


  // Camera permissions
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');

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

  const handleRescan = useCallback(() => {
    setScanResult(null);
    setIsExpanded(false);
    expandAnim.setValue(0);
  }, [expandAnim]);

  // Auto-scanning with OCR
  const performOCRScan = useCallback(async () => {
    if (!cameraRef.current || isScanning || scanResult) return;

    setIsScanning(true);
    setDebugText('📸 Захват кадра...');

    try {
      let photoPath: string | null = null;

      // Пытаемся сначала takeSnapshot (быстрее), затем takePhoto
      try {
        const snapshot = await cameraRef.current.takeSnapshot({
          quality: 70,
        });
        if (snapshot?.path) {
          photoPath = snapshot.path;
          setDebugText('✅ Снимок получен (snapshot)');
        }
      } catch (snapshotError) {
        console.log('takeSnapshot failed, trying takePhoto...', snapshotError);
        setDebugText('⚠️ Snapshot не поддерживается, пробую takePhoto...');
        
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'speed',
          enableShutterSound: false,
        });
        if (photo?.path) {
          photoPath = photo.path;
          setDebugText('✅ Фото получено (takePhoto)');
        }
      }

      if (!photoPath) {
        setDebugText('❌ Не удалось получить изображение');
        return;
      }

      // Убедимся, что путь начинается с file://
      const imagePath = photoPath.startsWith('file://') 
        ? photoPath 
        : `file://${photoPath}`;

      setDebugText('🔍 Распознавание текста...');

      // Распознавание с использованием LATIN скрипта (поддерживает кириллицу)
      const result = await TextRecognition.recognize(imagePath, TextRecognitionScript.LATIN);
      const ocrText = result.text;
      
      console.log('✅ OCR Text:', ocrText);
      
      // Показываем первые 60 символов на экране
      const displayText = ocrText.length > 60 
        ? `OCR: ${ocrText.substring(0, 60)}...` 
        : `OCR: ${ocrText}`;
      setDebugText(displayText);

      const product = findProductByOCRText(ocrText);
      if (product) {
        setDebugText(`✅ Найден: ${product.name}`);
        const selected = profile?.selectedAllergens ?? [];
        const scanRes = scanProduct(product, selected);
        setScanResult(scanRes);
        if (scanIntervalRef.current) {
          clearInterval(scanIntervalRef.current);
          scanIntervalRef.current = null;
        }
      } else {
        setDebugText(`❌ Товар не найден. OCR: ${ocrText.substring(0, 40)}...`);
      }
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      console.error('OCR scan error:', errorMsg);
      setDebugText(`❌ Ошибка: ${errorMsg.substring(0, 50)}`);
    } finally {
      setIsScanning(false);
    }
  }, [isScanning, scanResult, profile]);

  // Auto-scan interval
  useEffect(() => {
    if (!hasPermission || !device || scanResult) {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
      return;
    }

    scanIntervalRef.current = setInterval(() => {
      performOCRScan();
    }, 1500);

    return () => {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
    };
  }, [hasPermission, device, scanResult, performOCRScan]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const matchedLabels = scanResult?.matchedAllergens.map(getAllergenLabel).join(', ') ?? '';
  const traceLabels = scanResult?.matchedTraceAllergens.map(getAllergenLabel).join(', ') ?? '';
  const cfg = scanResult ? STATUS_CONFIG[scanResult.status] : STATUS_CONFIG.safe;

  // Permission screen
  if (!hasPermission) {
    return (
      <View style={styles.permissionContainer}>
        <View style={styles.permissionContent}>
          <Text style={styles.permissionTitle}>📷 Доступ к камере</Text>
          <Text style={styles.permissionText}>
            AllergyAR требуется доступ к камере для сканирования упаковок продуктов и
            распознавания состава в режиме реального времени.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            activeOpacity={0.85}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>Разрешить доступ к камере</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.settingsLinkButton}
            activeOpacity={0.7}
            onPress={() => Linking.openSettings()}
          >
            <Text style={styles.settingsLinkText}>Открыть настройки приложения</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.permissionContainer}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={styles.loadingText}>Загрузка камеры...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera */}
      <Camera
        ref={cameraRef}
        device={device}
        isActive={isFocused && !scanResult}
        style={StyleSheet.absoluteFill}
        photo={true}
      />

      {/* Header overlay */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.settingsButton}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('AllergenProfile')}
        >
          <Text style={styles.settingsText}>⚙</Text>
        </TouchableOpacity>
        {scanResult ? (
          <TouchableOpacity
            style={styles.rescanButton}
            activeOpacity={0.8}
            onPress={handleRescan}
          >
            <Text style={styles.rescanText}>🔄 Сканировать снова</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.resetButton}
            activeOpacity={0.8}
            onPress={handleReset}
          >
            <Text style={styles.resetText}>Сбросить обучение</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Hint and frame */}
      <View style={styles.overlayHint}>
        <View style={styles.hint}>
          <Text style={styles.hintText}>
            {isScanning ? '🔍 Сканирование...' : 'Наведите камеру на упаковку'}
          </Text>
        </View>
        {!scanResult && <View style={styles.centerFrame} />}
        {/* Debug text display */}
        {!scanResult && (
          <View style={styles.debugContainer}>
            <Text style={styles.debugText}>{debugText}</Text>
          </View>
        )}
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
                <View style={styles.disclaimerBox}>
                  <Text style={styles.disclaimerText}>
                    ⚠️ Результат носит информационный характер — сверьтесь с оригинальной маркировкой
                  </Text>
                </View>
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

      {/* Collapsible test panel */}
      <View style={styles.testPanelContainer}>
        <TouchableOpacity
          style={styles.testPanelToggle}
          activeOpacity={0.85}
          onPress={() => setShowTestPanel((prev) => !prev)}
        >
          <Text style={styles.testPanelToggleText}>
            {showTestPanel ? '▼' : '▲'} Тест (для отладки)
          </Text>
        </TouchableOpacity>
        {showTestPanel && (
          <View style={styles.testPanel}>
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
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  permissionContent: {
    alignItems: 'center',
    maxWidth: 360,
  },
  permissionTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 16,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    marginBottom: 16,
    width: '100%',
    alignItems: 'center',
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  settingsLinkButton: {
    paddingVertical: 12,
  },
  settingsLinkText: {
    color: '#10B981',
    fontSize: 15,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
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
  rescanButton: {
    height: 44,
    backgroundColor: 'rgba(16, 185, 129, 0.9)',
    borderRadius: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rescanText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  overlayHint: {
    position: 'absolute',
    top: 104,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  hint: {
    position: 'absolute',
    top: 0,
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
  debugContainer: {
    position: 'absolute',
    bottom: -80,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: 60,
  },
  debugText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 16,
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
disclaimerBox: {
backgroundColor: 'rgba(251, 191, 36, 0.15)',
borderRadius: 12,
padding: 12,
marginBottom: 12,
borderWidth: 1,
borderColor: 'rgba(251, 191, 36, 0.3)',
},
disclaimerText: {
color: '#FCD34D',
fontSize: 12,
fontWeight: '600',
textAlign: 'center',
lineHeight: 18,
},
testPanelContainer: {
position: 'absolute',
bottom: 0,
left: 0,
right: 0,
zIndex: 10,
},
testPanelToggle: {
backgroundColor: 'rgba(255, 255, 255, 0.95)',
paddingVertical: 10,
alignItems: 'center',
borderTopWidth: 1,
borderTopColor: '#E2E8F0',
},
testPanelToggleText: {
fontSize: 13,
fontWeight: '600',
color: '#64748B',
},
testPanel: {
backgroundColor: '#FFFFFF',
paddingTop: 12,
paddingHorizontal: 20,
paddingBottom: 32,
borderTopWidth: 1,
borderTopColor: '#E2E8F0',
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
