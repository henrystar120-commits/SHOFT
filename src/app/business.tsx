import React, { useState } from 'react';
import { SHOFT_API_URL } from '../lib/shoft-api';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#111111';

export default function BusinessScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [shop, setShop] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');

  const categories = [
    'Mode',
    'Électronique',
    'Beauté',
    'Maison',
    'Alimentation',
    'Autre',
  ];

  async function createShop() {
    if (!name.trim() || !email.trim() || !phone.trim() || !shop.trim() || !category || !password) {
      Alert.alert('Informations manquantes', 'Remplis tous les champs obligatoires.');
      return;
    }

    if (password.length < 10) {
      Alert.alert('Mot de passe trop court', 'Utilise au moins 10 caractères.');
      return;
    }

    try {
      const response = await fetch(`${SHOFT_API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Erreur serveur (${response.status})`);

      const storeResponse = await fetch(`${SHOFT_API_URL}/api/store`, {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${result.token}`,
        },
        body: JSON.stringify({ name: shop.trim(), description: description.trim() }),
      });

      const storeResult = await storeResponse.json().catch(() => ({}));
      if (!storeResponse.ok) throw new Error(storeResult.error || 'Compte créé, mais la boutique n’a pas pu être configurée.');

      if (typeof window !== 'undefined') {
        window.localStorage.setItem('shoft-auth-v1', JSON.stringify({
          token: result.token,
          user: result.user,
          store: storeResult.store || result.store,
        }));
      }

      Alert.alert('Bienvenue sur SHOFT', 'Ton compte vendeur et ta boutique ont été enregistrés sur le serveur.');
    } catch (error) {
      Alert.alert('Inscription impossible', error instanceof Error ? error.message : 'Vérifie que le serveur SHOFT fonctionne.');
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.crown}>♛</Text>
          </View>
          <Text style={styles.brand}>SHOFT BUSINESS</Text>
        </View>

        <Text style={styles.tag}>ESPACE VENDEUR</Text>
        <Text style={styles.title}>Crée ta boutique.</Text>
        <Text style={styles.subtitle}>
          Rejoins SHOFT et commence à développer ton commerce.
        </Text>

        <Text style={styles.section}>Tes informations</Text>

        <Text style={styles.label}>Nom complet *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ton nom et prénom"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Adresse e-mail *</Text>
        <TextInput
          style={styles.input}
          placeholder="exemple@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Téléphone *</Text>
        <TextInput
          style={styles.input}
          placeholder="+241 ..."
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        <View style={styles.separator} />

        <Text style={styles.section}>Ta future boutique</Text>

        <Text style={styles.label}>Nom de la boutique *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex : Ma Boutique"
          value={shop}
          onChangeText={setShop}
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Présente ta boutique..."
          multiline
          value={description}
          onChangeText={setDescription}
        />

        <Text style={styles.label}>Catégorie *</Text>

        <View style={styles.categories}>
          {categories.map((item) => (
            <Pressable
              key={item}
              onPress={() => setCategory(item)}
              style={[
                styles.category,
                category === item && styles.categoryActive,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  category === item && styles.categoryTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.button} onPress={createShop}>
          <Text style={styles.buttonText}>Créer ma boutique →</Text>
        </Pressable>

        <Text style={styles.note}>* Ton compte et ta boutique sont enregistrés sur le serveur SHOFT.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { padding: 22, paddingBottom: 45 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 30,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  crown: { color: '#FFFFFF', fontSize: 26 },
  brand: { fontSize: 19, fontWeight: '900', color: '#111111' },
  tag: { color: BLUE, fontWeight: '900', fontSize: 11, letterSpacing: 2 },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#111111',
    marginTop: 9,
  },
  subtitle: { color: '#707070', fontSize: 14, marginTop: 8, lineHeight: 21 },
  section: {
    fontSize: 19,
    fontWeight: '900',
    color: '#111111',
    marginTop: 28,
    marginBottom: 13,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#777777',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E6E6E6',
    borderRadius: 13,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 14,
    color: '#111111',
    backgroundColor: '#FFFFFF',
  },
  multiline: { minHeight: 95, textAlignVertical: 'top' },
  separator: { height: 1, backgroundColor: '#E6E6E6', marginTop: 28 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  category: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    borderRadius: 20,
  },
  categoryActive: { backgroundColor: BLUE, borderColor: BLUE },
  categoryText: { color: '#707070', fontSize: 12, fontWeight: '700' },
  categoryTextActive: { color: '#FFFFFF' },
  button: {
    backgroundColor: BLUE,
    padding: 17,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 30,
  },
  buttonText: { color: '#FFFFFF', fontWeight: '900', fontSize: 15 },
  note: {
    color: '#777777',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 18,
    lineHeight: 17,
  },
});