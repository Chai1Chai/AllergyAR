import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types';
import { ROOT_STORAGE_KEY } from '../constants/storage';
import WelcomeIcon from '../assets/img/Welcome_icon.svg';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function SplashScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [, setIsLoading] = useState(true);

  useEffect(() => {
    const checkProfile = async () => {
      try {
        const stored = await AsyncStorage.getItem(ROOT_STORAGE_KEY);
        setIsLoading(false);
        setTimeout(() => {
          if (stored) {
            navigation.replace('Scanner');
          } else {
            navigation.replace('Welcome');
          }
        }, 1500);
      } catch {
        setIsLoading(false);
        setTimeout(() => navigation.replace('Welcome'), 1500);
      }
    };
    checkProfile();
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.centerContent}>
        <View style={styles.logoBox}>
          <WelcomeIcon width={100} height={100} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>AllergyAR</Text>
        <Text style={styles.slogan}>
          Безопасный выбор продуктов за{'\n'}секунду
        </Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.loadingText}>Загрузка...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'space-between',
    paddingVertical: 48,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoBox: {
    width: 120,
    height: 120,
    borderRadius: 28,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  title: {
    fontSize: 38,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  slogan: {
    fontSize: 17,
    fontWeight: '400',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 16,
  },
  progressTrack: {
    width: 130,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    width: '45%',
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 2,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
});
