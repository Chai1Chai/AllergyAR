import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, AllergenKey } from '../types';
import { ALLERGENS } from '../data/allergens';
import { ROOT_STORAGE_KEY } from '../constants/storage';

import MilkIcon from '../assets/img/milk_icon.svg';
import EggIcon from '../assets/img/egg_icon.svg';
import PeanutIcon from '../assets/img/peanut_icon.svg';
import NutIcon from '../assets/img/nut_icon.svg';
import WheatIcon from '../assets/img/wheat_icon.svg';
import SoyIcon from '../assets/img/soy_icon.svg';
import FishIcon from '../assets/img/fish_icon.svg';
import ShellfishIcon from '../assets/img/shellfish_icon.svg';

const ALLERGEN_ICONS: Record<AllergenKey, React.ComponentType<any>> = {
  milk: MilkIcon,
  eggs: EggIcon,
  peanuts: PeanutIcon,
  nuts: NutIcon,
  gluten: WheatIcon,
  soy: SoyIcon,
  fish: FishIcon,
  seafood: ShellfishIcon,
};

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 40 - 12) / 2;

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function AllergenProfileScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [selected, setSelected] = useState<Record<AllergenKey, boolean>>({
    milk: false,
    eggs: false,
    peanuts: false,
    nuts: false,
    gluten: false,
    soy: false,
    fish: false,
    seafood: false,
  });

  useEffect(() => {
    const loadSaved = async () => {
      try {
        const stored = await AsyncStorage.getItem(ROOT_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed.selectedAllergens)) {
            const restored: Record<AllergenKey, boolean> = {
              milk: false,
              eggs: false,
              peanuts: false,
              nuts: false,
              gluten: false,
              soy: false,
              fish: false,
              seafood: false,
            };
            parsed.selectedAllergens.forEach((key: AllergenKey) => {
              restored[key] = true;
            });
            setSelected(restored);
          }
        }
      } catch (e) {
        console.error('Failed to load profile', e);
      }
    };
    loadSaved();
  }, []);

  const toggle = (key: AllergenKey) => {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    const chosen = Object.keys(selected).filter(
      (k) => selected[k as AllergenKey]
    ) as AllergenKey[];
    const profile = {
      selectedAllergens: chosen,
      updatedAt: new Date().toISOString(),
    };
    try {
      await AsyncStorage.setItem(ROOT_STORAGE_KEY, JSON.stringify(profile));
      navigation.replace('Scanner');
    } catch (e) {
      console.error('Failed to save profile', e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Выберите ваши{'\n'}аллергены</Text>
          <Text style={styles.subtitle}>
            Мы будем выделять их при сканировании
          </Text>
        </View>

        <View style={styles.grid}>
          {ALLERGENS.map((a) => {
            const Icon = ALLERGEN_ICONS[a.key];
            const isSelected = selected[a.key];
            return (
              <TouchableOpacity
                key={a.key}
                activeOpacity={0.8}
                style={[styles.card, isSelected && styles.selectedCard]}
                onPress={() => toggle(a.key)}
              >
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.iconBadge,
                      isSelected && styles.selectedIconBadge,
                    ]}
                  >
                    <Icon
                      width={22}
                      height={22}
                      color={isSelected ? '#059669' : '#334155'}
                    />
                  </View>

                  <View
                    style={[
                      styles.checkbox,
                      isSelected && styles.selectedCheckbox,
                    ]}
                  >
                    {isSelected && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                </View>

                <Text
                  style={[styles.label, isSelected && styles.selectedLabel]}
                  numberOfLines={2}
                >
                  {a.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.infoBanner}>
          <View style={styles.infoIconCircle}>
            <Text style={styles.infoIconText}>i</Text>
          </View>
          <Text style={styles.infoText}>
            Профиль можно изменить в сканере.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.saveButton}
          activeOpacity={0.85}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>
            Сохранить и перейти к сканеру
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingTop: 28,
    paddingHorizontal: 20,
    paddingBottom: 110,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'left',
    lineHeight: 38,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'left',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  card: {
    width: CARD_WIDTH,
    height: 112,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 14,
    justifyContent: 'space-between',
  },
  selectedCard: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIconBadge: {
    backgroundColor: '#D1FAE5',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCheckbox: {
    borderColor: '#10B981',
    backgroundColor: '#10B981',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 16,
  },
  label: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'left',
  },
  selectedLabel: {
    color: '#0F172A',
    fontWeight: '700',
  },
  infoBanner: {
    marginTop: 18,
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoIconCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIconText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    lineHeight: 14,
  },
  infoText: {
    fontSize: 13.5,
    color: '#475569',
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  saveButton: {
    width: '100%',
    backgroundColor: '#10B981',
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
