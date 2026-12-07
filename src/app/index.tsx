import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Category = 'Tout' | 'Électronique' | 'Mode' | 'Chaussures' | 'Maison' | 'Beauté' | 'Sports' | 'Accessoires';
type Screen = 'home' | 'explore' | 'favorites' | 'cart' | 'profile' | 'seller' | 'admin' | 'store' | 'finance' | 'orders' | 'products' | 'marketing' | 'analytics' | 'delivery' | 'team' | 'apps' | 'ai';
type Product = {
  id: string;
  name: string;
  category: Exclude<Category, 'Tout'>;
  price: number;
  oldPrice?: number;
  emoji: string;
  seller: string;
  rating: number;
  reviews: number;
  stock: number;
  location: string;
  description: string;
  badge?: string;
  colors?: string[];
  sizes?: string[];
};

type Shop = { name: string; initials: string; category: string; rating: string; location: string; verified?: boolean };

const C = {
  ink: '#222222', muted: '#747474', blue: '#262626', blueDark: '#EAEAEA', pale: '#EEEEEE',
  page: '#F5F5F5', white: '#FFFFFF', line: '#E3E3E3', green: '#555555', red: '#555555',
  gold: '#444444', dark: '#262626', soft: 'rgba(255,255,255,0.76)',
};

const CATEGORIES: { name: Category; icon: string }[] = [
  { name: 'Tout', icon: '✦' }, { name: 'Électronique', icon: '⌘' }, { name: 'Mode', icon: '♧' },
  { name: 'Chaussures', icon: '◈' }, { name: 'Maison', icon: '⌂' }, { name: 'Beauté', icon: '✿' },
  { name: 'Sports', icon: '⚽' }, { name: 'Accessoires', icon: '◇' },
];

const PRODUCTS: Product[] = [];

const SHOPS: Shop[] = [];

const API_BASE = (process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:4000').replace(/\/$/,'');

const money = (amount: number) => `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;

function ActionButton({ label, onPress, secondary = false, compact = false }: { label: string; onPress: () => void; secondary?: boolean; compact?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.actionButton, secondary && styles.actionButtonSecondary, compact && styles.actionButtonCompact]}>
      <Text style={[styles.actionButtonText, secondary && styles.actionButtonTextSecondary, compact && styles.actionButtonTextCompact]}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const columns = width >= 1050 ? 4 : width >= 690 ? 3 : 2;
  const horizontalPadding = width >= 1000 ? 32 : 18;
  const cardWidth = `${(100 - (columns - 1) * 2.4) / columns}%` as `${number}%`;

  const [screen, setScreen] = useState<Screen>('home');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category>('Tout');
  const [sort, setSort] = useState<'relevance' | 'priceUp' | 'priceDown' | 'rating'>('relevance');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [compare, setCompare] = useState<string[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [customProducts, setCustomProducts] = useState<Product[]>([]);
  const [serverProducts, setServerProducts] = useState<Product[]>([]);
  const [serverShops, setServerShops] = useState<Shop[]>([]);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<any>(null);
  const [accountMode, setAccountMode] = useState<'login' | 'register'>('login');
  const [accountType, setAccountType] = useState<'buyer' | 'merchant'>('buyer');
  const [accountName, setAccountName] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountPhone, setAccountPhone] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [accountBusy, setAccountBusy] = useState(false);
  const [storeName, setStoreName] = useState('Ma boutique SHOFT');
  const [storeDescription, setStoreDescription] = useState('Une boutique indépendante propulsée par SHOFT.');
  const [storePublished, setStorePublished] = useState(false);
  const [draftProductName, setDraftProductName] = useState('');
  const [draftProductPrice, setDraftProductPrice] = useState('');
  const [draftProductStock, setDraftProductStock] = useState('1');
  const [campaignName, setCampaignName] = useState('');
  const [campaigns, setCampaigns] = useState<string[]>([]);
  const [teamEmail, setTeamEmail] = useState('');
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [localOrders, setLocalOrders] = useState<string[]>([]);
  const [serverOrders, setServerOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof globalThis.localStorage === 'undefined') return;
    try {
      const saved = globalThis.localStorage.getItem('shoft-workspace-v1');
      if (!saved) return;
      const data = JSON.parse(saved);
      if (Array.isArray(data.customProducts)) setCustomProducts(data.customProducts);
      if (typeof data.storeName === 'string') setStoreName(data.storeName);
      if (typeof data.storeDescription === 'string') setStoreDescription(data.storeDescription);
      if (typeof data.storePublished === 'boolean') setStorePublished(data.storePublished);
      if (Array.isArray(data.campaigns)) setCampaigns(data.campaigns);
      if (Array.isArray(data.teamMembers)) setTeamMembers(data.teamMembers);
    } catch { /* Données locales invalides : le projet démarre avec un espace vierge. */ }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof globalThis.localStorage === 'undefined') return;
    globalThis.localStorage.setItem('shoft-workspace-v1', JSON.stringify({
      customProducts, storeName, storeDescription, storePublished, campaigns, teamMembers,
    }));
  }, [customProducts, storeName, storeDescription, storePublished, campaigns, teamMembers]);

  useEffect(() => {
    let active = true;

    const loadPublicCatalog = async () => {
      try {
        const [productsResponse, storesResponse] = await Promise.all([
          fetch(`${API_BASE}/api/public/products`),
          fetch(`${API_BASE}/api/public/stores`)
        ]);

        if (!productsResponse.ok || !storesResponse.ok) {
          throw new Error('Catalogue indisponible');
        }

        const productsData = await productsResponse.json();
        const storesData = await storesResponse.json();

        if (active) {
          setServerProducts(Array.isArray(productsData.products) ? productsData.products : []);
          setServerShops(Array.isArray(storesData.stores) ? storesData.stores : []);
        }
      } catch (error) {
        console.warn('[SHOFT] Catalogue serveur indisponible :', error);
        if (active) {
          setServerProducts([]);
          setServerShops([]);
        }
      }
    };

    loadPublicCatalog();
    const refresh = setInterval(loadPublicCatalog, 60000);

    return () => {
      active = false;
      clearInterval(refresh);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreShoftSession() {
      try {
        if (typeof window === 'undefined') return;
        const saved = window.localStorage.getItem('shoft-auth-v1');
        if (!saved) return;

        const session = JSON.parse(saved);
        if (!session?.token) {
          window.localStorage.removeItem('shoft-auth-v1');
          return;
        }

        const response = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json' },
        });

        if (!response.ok) {
          window.localStorage.removeItem('shoft-auth-v1');
          return;
        }

        const result = await response.json();
        if (!active) return;

        setAuthToken(session.token);
        setAuthUser(result.user || session.user || null);
        setProfileName((result.user || session.user)?.name || '');
        setProfileEmail((result.user || session.user)?.email || '');
        setProfilePhone((result.user || session.user)?.phone || '');
        window.localStorage.setItem('shoft-auth-v1', JSON.stringify({
          ...session,
          user: result.user || session.user,
          store: result.store || session.store,
        }));
      } catch (error) {
        console.error('Restauration de session SHOFT impossible:', error);
      }
    }

    restoreShoftSession();
    return () => { active = false; };
  }, []);

  const catalog = serverProducts;

  const cartCount = Object.values(cart).reduce((sum, value) => sum + value, 0);
  const cartProducts = catalog.filter((product) => (cart[product.id] || 0) > 0);
  const subtotal = cartProducts.reduce((sum, product) => sum + product.price * cart[product.id], 0);
  const discount = couponApplied ? Math.round(subtotal * 0.1) : 0;
  const total = subtotal - discount;
  const comparedProducts = catalog.filter((product) => compare.includes(product.id));

  const filteredProducts = useMemo(() => {
    let list = catalog.filter((product) => {
      const q = search.trim().toLocaleLowerCase('fr');
      const matchesText = !q || `${product.name} ${product.category} ${product.seller} ${product.location}`.toLocaleLowerCase('fr').includes(q);
      const matchesCategory = category === 'Tout' || product.category === category;
      const matchesFavorite = screen !== 'favorites' || favorites.includes(product.id);
      return matchesText && matchesCategory && matchesFavorite;
    });
    if (sort === 'priceUp') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'priceDown') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [search, category, screen, favorites, sort]);

  const go = (next: Screen) => {
    setScreen(next);
    setSearch('');
    setCategory('Tout');
  };

  const toggleFavorite = (id: string) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const addToCart = (id: string) => setCart((current) => ({ ...current, [id]: (current[id] || 0) + 1 }));
  const changeQuantity = (id: string, amount: number) => setCart((current) => {
    const next = { ...current };
    const quantity = (next[id] || 0) + amount;
    if (quantity <= 0) delete next[id]; else next[id] = quantity;
    return next;
  });
  const toggleCompare = (id: string) => setCompare((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length >= 3 ? current : [...current, id]);

  const showProduct = (product: Product) => {
    setSelected(product);
    setSelectedColor(product.colors?.[0] || '');
    setSelectedSize(product.sizes?.[0] || '');
  };


  const renderProduct = (product: Product) => (
    <View key={product.id} style={[styles.productCard, { width: cardWidth }]}>
      <Pressable onPress={() => showProduct(product)} style={styles.productImageArea}>
        <View style={styles.productImageCircle}><Text style={styles.productEmoji}>{product.emoji}</Text></View>
        {product.badge ? <View style={styles.productBadge}><Text style={styles.productBadgeText}>{product.badge}</Text></View> : null}
      </Pressable>
      <Pressable style={styles.heartButton} onPress={() => toggleFavorite(product.id)}>
        <Text style={[styles.heartText, favorites.includes(product.id) && styles.heartSelected]}>{favorites.includes(product.id) ? '♥' : '♡'}</Text>
      </Pressable>
      <View style={styles.productBody}>
        <Text style={styles.productCategory}>{product.category}</Text>
        <Pressable onPress={() => showProduct(product)}><Text style={styles.productName} numberOfLines={1}>{product.name}</Text></Pressable>
        <View style={styles.ratingRow}><Text style={styles.star}>★</Text><Text style={styles.ratingText}>{product.rating.toFixed(1)}</Text><Text style={styles.reviewText}>({product.reviews})</Text></View>
        <Text style={styles.productPrice}>{money(product.price)}</Text>
        {product.oldPrice ? <Text style={styles.oldPrice}>{money(product.oldPrice)}</Text> : <Text style={styles.oldPrice}>Prix boutique</Text>}
        <Text style={styles.sellerLine} numberOfLines={1}>Vendu par {product.seller}</Text>
        <View style={styles.productActions}>
          <Pressable style={styles.addCartButton} onPress={() => addToCart(product.id)}><Text style={styles.addCartText}>＋ Panier</Text></Pressable>
          <Pressable style={[styles.compareButton, compare.includes(product.id) && styles.compareButtonActive]} onPress={() => toggleCompare(product.id)}><Text style={[styles.compareText, compare.includes(product.id) && styles.compareTextActive]}>⇄</Text></Pressable>
        </View>
      </View>
    </View>
  );

  const renderProductGrid = (list: Product[]) => list.length ? (
    <View style={styles.productGrid}>{list.map(renderProduct)}</View>
  ) : (
    <View style={styles.emptyCard}><Text style={styles.emptyIcon}>⌕</Text><Text style={styles.emptyTitle}>Aucun résultat</Text><Text style={styles.emptyText}>Essaie un autre mot-clé ou change de catégorie.</Text><ActionButton label="Réinitialiser" onPress={() => { setSearch(''); setCategory('Tout'); }} compact /></View>
  );

  const renderSearchAndFilters = () => (
    <>
      <View style={styles.searchBox}><Text style={styles.searchGlyph}>⌕</Text><TextInput value={search} onChangeText={setSearch} placeholder="Rechercher un produit, une boutique..." placeholderTextColor="#777777" style={styles.searchInput} returnKeyType="search" />{search ? <Pressable onPress={() => setSearch('')}><Text style={styles.clearSearch}>×</Text></Pressable> : null}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRail}>
        {CATEGORIES.map((item) => <Pressable key={item.name} onPress={() => setCategory(item.name)} style={[styles.categoryChip, category === item.name && styles.categoryChipActive]}><Text style={[styles.categoryChipIcon, category === item.name && styles.categoryChipTextActive]}>{item.icon}</Text><Text style={[styles.categoryChipText, category === item.name && styles.categoryChipTextActive]}>{item.name}</Text></Pressable>)}
      </ScrollView>
      <View style={styles.filterRow}><Text style={styles.resultsText}>{filteredProducts.length} produit(s)</Text><Pressable onPress={() => setSort((current) => current === 'relevance' ? 'priceUp' : current === 'priceUp' ? 'priceDown' : current === 'priceDown' ? 'rating' : 'relevance')} style={styles.sortControl}><Text style={styles.sortControlText}>⇅ {sort === 'relevance' ? 'Pertinence' : sort === 'priceUp' ? 'Prix ↑' : sort === 'priceDown' ? 'Prix ↓' : 'Mieux notés'}</Text></Pressable></View>
    </>
  );

  const renderShopCards = () => <View style={styles.shopGrid}>{serverShops.map((shop) => <Pressable key={shop.name} style={styles.shopCard} onPress={() => { setSearch(shop.name); setScreen('explore'); }}><View style={styles.shopAvatar}><Text style={styles.shopInitials}>{shop.initials}</Text></View><View style={styles.shopInfo}><View style={styles.shopTitleLine}><Text style={styles.shopName}>{shop.name}</Text>{shop.verified ? <Text style={styles.verified}>✓</Text> : null}</View><Text style={styles.shopCategory}>{shop.category}</Text><Text style={styles.shopMeta}>★ {shop.rating} · {shop.location}</Text></View><Text style={styles.shopArrow}>›</Text></Pressable>)}</View>;

  const renderHome = () => (
    <>
      <View style={styles.welcomeRow}><View style={{ flex: 1 }}><Text style={styles.eyebrow}>LE MARKETPLACE QUI RAPPROCHE</Text><Text style={styles.welcomeTitle}>Tout commence ici.</Text><Text style={styles.welcomeSubtitle}>Découvre des produits, des boutiques et de belles opportunités.</Text></View><View style={styles.welcomeMark}><Text style={styles.welcomeMarkText}>S</Text></View></View>
      <View style={styles.hero}><View style={styles.heroContent}><View style={styles.heroPill}><Text style={styles.heroPillText}>✦ LA SÉLECTION SHOFT</Text></View><Text style={styles.heroTitle}>Le shopping,{ '\n' }à ta façon.</Text><Text style={styles.heroText}>Des boutiques à découvrir. Des produits à aimer. Tout au même endroit.</Text><ActionButton label="Explorer les produits  →" onPress={() => go('explore')} /></View><View style={styles.heroArtwork}><Text style={styles.heroBag}>🛍️</Text><View style={styles.heroOrb} /></View></View>
      <View style={styles.trustStrip}><View style={styles.trustItem}><Text style={styles.trustIcon}>✓</Text><Text style={styles.trustLabel}>Boutiques à découvrir</Text></View><View style={styles.trustItem}><Text style={styles.trustIcon}>◇</Text><Text style={styles.trustLabel}>Choix varié</Text></View><View style={styles.trustItem}><Text style={styles.trustIcon}>♡</Text><Text style={styles.trustLabel}>Tes favoris</Text></View></View>
      <View style={styles.sectionHeading}><View><Text style={styles.sectionEyebrow}>PARCOURIR</Text><Text style={styles.sectionTitle}>Nos catégories</Text></View><Pressable onPress={() => go('explore')}><Text style={styles.seeAll}>Tout voir  →</Text></Pressable></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.homeCategoryRail}>{CATEGORIES.filter((item) => item.name !== 'Tout').map((item) => <Pressable key={item.name} onPress={() => { go('explore'); setCategory(item.name); }} style={styles.homeCategory}><View style={styles.homeCategoryIcon}><Text style={styles.homeCategoryEmoji}>{item.icon}</Text></View><Text style={styles.homeCategoryName}>{item.name}</Text></Pressable>)}</ScrollView>
      <View style={styles.sectionHeading}><View><Text style={styles.sectionEyebrow}>À NE PAS MANQUER</Text><Text style={styles.sectionTitle}>Offres du moment</Text></View><Pressable onPress={() => go('explore')}><Text style={styles.seeAll}>Voir tout  →</Text></Pressable></View>
      {renderProductGrid(catalog.filter((product) => product.oldPrice).slice(0, columns * 2))}
      <View style={styles.sectionHeading}><View><Text style={styles.sectionEyebrow}>NOS PARTENAIRES</Text><Text style={styles.sectionTitle}>Boutiques à découvrir</Text></View><Pressable onPress={() => go('explore')}><Text style={styles.seeAll}>Explorer  →</Text></Pressable></View>
      {renderShopCards()}
      <View style={styles.sellerBanner}><View style={{ flex: 1 }}><Text style={styles.sellerBannerEyebrow}>TU ES VENDEUR ?</Text><Text style={styles.sellerBannerTitle}>Fais grandir ton commerce avec SHOFT.</Text><Text style={styles.sellerBannerText}>Présente tes produits et développe ta boutique dans un espace dédié.</Text><ActionButton label="Découvrir SHOFT BUSINESS  →" onPress={() => go('seller')} /></View><Text style={styles.sellerBannerEmoji}>🏪</Text></View>
    </>
  );

  const renderExplore = () => <><View style={styles.pageIntro}><Text style={styles.eyebrow}>À TOI DE CHOISIR</Text><Text style={styles.pageTitle}>Découvrir</Text><Text style={styles.pageSubtitle}>Recherche, filtre et compare les produits des boutiques SHOFT.</Text></View>{renderSearchAndFilters()}{renderProductGrid(filteredProducts)}</>;

  const renderFavorites = () => <><View style={styles.pageIntro}><Text style={styles.eyebrow}>TES SÉLECTIONS</Text><Text style={styles.pageTitle}>Mes favoris</Text><Text style={styles.pageSubtitle}>Retrouve ici les produits que tu souhaites garder.</Text></View>{renderSearchAndFilters()}{renderProductGrid(filteredProducts)}</>;

  const renderCart = () => (
    <><View style={styles.pageIntro}><Text style={styles.eyebrow}>AVANT DE VALIDER</Text><Text style={styles.pageTitle}>Ton panier</Text><Text style={styles.pageSubtitle}>{cartCount} article(s) · Vérifie tes sélections.</Text></View>
      {cartProducts.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyIcon}>🛍️</Text><Text style={styles.emptyTitle}>Ton panier est vide</Text><Text style={styles.emptyText}>Parcours les boutiques et ajoute les produits qui te plaisent.</Text><ActionButton label="Découvrir les produits" onPress={() => go('explore')} /></View> : <>
        {cartProducts.map((product) => <View key={product.id} style={styles.cartLine}><View style={styles.cartProductIcon}><Text style={{ fontSize: 33 }}>{product.emoji}</Text></View><View style={styles.cartProductInfo}><Text style={styles.cartProductName}>{product.name}</Text><Text style={styles.cartSeller}>{product.seller} · {product.location}</Text><Text style={styles.cartPrice}>{money(product.price)}</Text><View style={styles.quantityControls}><Pressable style={styles.quantityButton} onPress={() => changeQuantity(product.id, -1)}><Text style={styles.quantityButtonText}>−</Text></Pressable><Text style={styles.quantityValue}>{cart[product.id]}</Text><Pressable style={styles.quantityButton} onPress={() => changeQuantity(product.id, 1)}><Text style={styles.quantityButtonText}>＋</Text></Pressable></View></View><Pressable onPress={() => changeQuantity(product.id, -cart[product.id])}><Text style={styles.removeItem}>Retirer</Text></Pressable></View>)}
        <View style={styles.summaryCard}><Text style={styles.summaryTitle}>Récapitulatif</Text><View style={styles.summaryRow}><Text style={styles.summaryLabel}>Sous-total</Text><Text style={styles.summaryValue}>{money(subtotal)}</Text></View><View style={styles.summaryRow}><Text style={styles.summaryLabel}>Réduction</Text><Text style={[styles.summaryValue, couponApplied && { color: C.green }]}>{couponApplied ? `− ${money(discount)}` : money(0)}</Text></View><View style={styles.couponRow}><TextInput value={coupon} onChangeText={setCoupon} placeholder="Code promo" placeholderTextColor="#777777" style={styles.couponInput} autoCapitalize="characters"/><Pressable style={styles.couponButton} onPress={() => { if (coupon.trim().toUpperCase() === 'SHOFT10') { setCouponApplied(true); Alert.alert('Code appliqué', 'La réduction de démonstration de 10 % est appliquée.'); } else { setCouponApplied(false); Alert.alert('Code non reconnu', 'Le code de démonstration disponible est SHOFT10.'); } }}><Text style={styles.couponButtonText}>Appliquer</Text></Pressable></View><View style={styles.summaryDivider}/><View style={styles.summaryRow}><Text style={styles.totalLabel}>Total estimatif</Text><Text style={styles.totalValue}>{money(total)}</Text></View><ActionButton label="Continuer vers la commande  →" onPress={() => (async () => {
  if (!authToken) {
    Alert.alert('Connexion nécessaire', 'Connecte-toi à ton compte SHOFT avant de valider ta commande.');
    return;
  }

  if (cartProducts.length === 0) {
    Alert.alert('Panier vide', 'Ajoute au moins un produit avant de continuer.');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({
        items: cartProducts.map(product => ({
          productId: product.id,
          quantity: cart[product.id]
        }))
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Impossible de créer la commande.');
    }

    setCart({});
    setCoupon('');
    setCouponApplied(false);

    const count = Array.isArray(result.orders) ? result.orders.length : 1;
    Alert.alert(
      'Commande enregistrée',
      `${count} commande(s) enregistrée(s) en attente de paiement. Aucun paiement n'a été effectué.`
    );
  } catch (error) {
    Alert.alert(
      'Commande impossible',
      error instanceof Error ? error.message : 'Une erreur est survenue.'
    );
  }
})()} /><Text style={styles.checkoutNotice}>Le paiement n'est pas activé dans cette version de démonstration.</Text></View>
      </>}
    </>
  );

  const accountRequest = async () => {
    if (accountBusy) return;
    setAccountBusy(true);
    try {
      const endpoint = accountMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = accountMode === 'login'
        ? { email: accountEmail.trim().toLowerCase(), password: accountPassword }
        : { name: accountName.trim(), email: accountEmail.trim().toLowerCase(), password: accountPassword, phone: accountPhone.trim(), accountType };
      const response = await fetch(`${API_BASE}${endpoint}`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Erreur ${response.status}`);
      if (typeof window !== 'undefined') window.localStorage.setItem('shoft-auth-v1', JSON.stringify({ token: result.token, user: result.user, store: result.store || null }));
      setAuthToken(result.token); setAuthUser(result.user);
      setProfileName(result.user.name || ''); setProfileEmail(result.user.email || ''); setProfilePhone(result.user.phone || '');
      setAccountPassword('');
      Alert.alert('Compte SHOFT', accountMode === 'login' ? 'Connexion réussie.' : 'Compte créé avec succès.');
    } catch (error) { Alert.alert('Compte inaccessible', error instanceof Error ? error.message : 'Réessaie.'); }
    finally { setAccountBusy(false); }
  };

  const saveAccountProfile = async () => {
    if (!authToken) return;
    try {
      const response = await fetch(`${API_BASE}/api/auth/profile`, { method: 'PATCH', headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify({ name: profileName, email: profileEmail, phone: profilePhone }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Modification impossible.');
      setAuthUser(result.user);
      const saved = JSON.parse(window.localStorage.getItem('shoft-auth-v1') || '{}');
      window.localStorage.setItem('shoft-auth-v1', JSON.stringify({ ...saved, user: result.user }));
      Alert.alert('Profil mis à jour', 'Tes informations ont été enregistrées.');
    } catch (error) { Alert.alert('Erreur', error instanceof Error ? error.message : 'Réessaie.'); }
  };

  const changeAccountPassword = async () => {
    if (!authToken) return;
    try {
      const response = await fetch(`${API_BASE}/api/auth/change-password`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify({ currentPassword, newPassword }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Modification impossible.');
      setCurrentPassword(''); setNewPassword('');
      Alert.alert('Mot de passe modifié', 'Ton nouveau mot de passe est actif.');
    } catch (error) { Alert.alert('Erreur', error instanceof Error ? error.message : 'Réessaie.'); }
  };

  const logoutAccount = async () => {
    try { if (authToken) await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${authToken}` } }); } catch {}
    if (typeof window !== 'undefined') window.localStorage.removeItem('shoft-auth-v1');
    setAuthToken(null); setAuthUser(null);
    Alert.alert('Déconnexion', 'Tu es déconnecté de SHOFT.');
  };

  const renderProfile = () => (
    <>
      <View style={styles.pageIntro}><Text style={styles.eyebrow}>ESPACE PERSONNEL</Text><Text style={styles.pageTitle}>Mon compte</Text><Text style={styles.pageSubtitle}>Gère tes informations et tes activités SHOFT.</Text></View>
      {!authToken ? (
        <View style={[styles.menuCard,{padding:18}]}>
          <Text style={{fontSize:20,fontWeight:'900',color:C.ink}}>Bienvenue sur SHOFT</Text>
          <Text style={{fontSize:12,color:C.muted,marginTop:6,marginBottom:16}}>Connecte-toi ou crée ton compte acheteur ou vendeur.</Text>
          <View style={{flexDirection:'row',gap:8,marginBottom:14}}>
            {(['login','register'] as const).map(mode=><Pressable key={mode} onPress={()=>setAccountMode(mode)} style={{flex:1,padding:12,borderRadius:10,backgroundColor:accountMode===mode?C.blue:C.soft}}><Text style={{textAlign:'center',fontWeight:'800',color:accountMode===mode?'#FFFFFF':C.ink}}>{mode==='login'?'Connexion':'Créer un compte'}</Text></Pressable>)}
          </View>
          {accountMode==='register' ? <>
            <TextInput value={accountName} onChangeText={setAccountName} placeholder="Nom complet" placeholderTextColor={C.muted} style={fieldStyle}/>
            <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
              {(['buyer','merchant'] as const).map(type=><Pressable key={type} onPress={()=>setAccountType(type)} style={{flex:1,padding:12,borderRadius:10,backgroundColor:accountType===type?C.pale:C.soft,borderWidth:1,borderColor:accountType===type?C.blue:C.line}}><Text style={{textAlign:'center',color:C.ink,fontWeight:'800'}}>{type==='buyer'?'Acheteur':'Vendeur'}</Text></Pressable>)}
            </View>
            <TextInput value={accountPhone} onChangeText={setAccountPhone} placeholder="Téléphone (facultatif)" placeholderTextColor={C.muted} style={fieldStyle}/>
          </>:null}
          <TextInput value={accountEmail} onChangeText={setAccountEmail} placeholder="Adresse e-mail" autoCapitalize="none" keyboardType="email-address" placeholderTextColor={C.muted} style={fieldStyle}/>
          <TextInput value={accountPassword} onChangeText={setAccountPassword} placeholder="Mot de passe (10 caractères minimum)" secureTextEntry placeholderTextColor={C.muted} style={fieldStyle}/>
          <Pressable onPress={accountRequest} disabled={accountBusy} style={{backgroundColor:C.blue,padding:15,borderRadius:12,marginTop:6}}><Text style={{textAlign:'center',color:'#FFFFFF',fontWeight:'900'}}>{accountBusy?'Patiente…':accountMode==='login'?'Se connecter':'Créer mon compte'}</Text></Pressable>
        </View>
      ) : (
        <>
          <View style={styles.profileCard}><View style={[styles.profileAvatar,{backgroundColor:C.pale}]}><Text style={[styles.profileAvatarText,{color:C.blue}]}>{(authUser?.name||'S').slice(0,1).toUpperCase()}</Text></View><View style={{flex:1}}><Text style={styles.profileName}>{authUser?.name || 'Compte SHOFT'}</Text><Text style={styles.profileCaption}>{authUser?.email} · {authUser?.role==='merchant'?'Compte vendeur':'Compte acheteur'}</Text></View><Text style={{color:C.green,fontWeight:'900',fontSize:11}}>ACTIF</Text></View>
          <View style={[styles.menuCard,{padding:16}]}>
            <Text style={{fontSize:16,fontWeight:'900',color:C.ink,marginBottom:12}}>Informations personnelles</Text>
            <TextInput value={profileName || authUser?.name || ''} onChangeText={setProfileName} placeholder="Nom complet" placeholderTextColor={C.muted} style={fieldStyle}/>
            <TextInput value={profileEmail || authUser?.email || ''} onChangeText={setProfileEmail} placeholder="Adresse e-mail" autoCapitalize="none" keyboardType="email-address" placeholderTextColor={C.muted} style={fieldStyle}/>
            <TextInput value={profilePhone} onChangeText={setProfilePhone} placeholder="Téléphone" placeholderTextColor={C.muted} style={fieldStyle}/>
            <Pressable onPress={saveAccountProfile} style={{backgroundColor:C.blue,padding:14,borderRadius:11}}><Text style={{color:'#FFFFFF',textAlign:'center',fontWeight:'900'}}>Enregistrer le profil</Text></Pressable>
          </View>
          <View style={[styles.menuCard,{padding:16}]}>
            <Text style={{fontSize:16,fontWeight:'900',color:C.ink}}>Sécurité du compte</Text>
            <TextInput value={currentPassword} onChangeText={setCurrentPassword} placeholder="Mot de passe actuel" secureTextEntry placeholderTextColor={C.muted} style={fieldStyle}/>
            <TextInput value={newPassword} onChangeText={setNewPassword} placeholder="Nouveau mot de passe (10 caractères min.)" secureTextEntry placeholderTextColor={C.muted} style={fieldStyle}/>
            <Pressable onPress={changeAccountPassword} style={{backgroundColor:C.dark,padding:14,borderRadius:11}}><Text style={{color:'#FFFFFF',textAlign:'center',fontWeight:'900'}}>Modifier le mot de passe</Text></Pressable>
          </View>
          <View style={styles.menuCard}>
            <Pressable style={styles.menuRow} onPress={()=>go('favorites')}><Text style={styles.menuIcon}>♡</Text><Text style={styles.menuLabel}>Mes favoris</Text><Text style={styles.menuValue}>{favorites.length}</Text><Text style={styles.chevron}>›</Text></Pressable>
            <Pressable style={styles.menuRow} onPress={()=>go('cart')}><Text style={styles.menuIcon}>▣</Text><Text style={styles.menuLabel}>Mon panier</Text><Text style={styles.menuValue}>{cartCount}</Text><Text style={styles.chevron}>›</Text></Pressable>
            <Pressable style={styles.menuRow} onPress={()=>go('orders')}><Text style={styles.menuIcon}>▤</Text><Text style={styles.menuLabel}>Mes commandes</Text><Text style={styles.chevron}>›</Text></Pressable>
          </View>
          {authUser?.role==='merchant' ? <ActionButton label="Ouvrir mon espace vendeur" onPress={()=>go('seller')}/> : null}
          <Pressable onPress={logoutAccount} style={{padding:15,borderRadius:12,borderWidth:1,borderColor:C.red,marginTop:12}}><Text style={{color:C.red,textAlign:'center',fontWeight:'900'}}>Se déconnecter</Text></Pressable>
        </>
      )}
      <View style={styles.roleCards}><Pressable style={styles.roleCard} onPress={()=>go('seller')}><Text style={styles.roleIcon}>▣</Text><Text style={styles.roleTitle}>Espace vendeur</Text><Text style={styles.roleText}>Découvre les outils commerciaux SHOFT.</Text><Text style={styles.roleLink}>Ouvrir BUSINESS →</Text></Pressable></View>
    </>
  );

  const renderSeller = () => (
    <><View style={styles.dashboardTop}><Text style={styles.dashboardEyebrow}>SHOFT BUSINESS</Text><Text style={styles.dashboardTitle}>Pilote ta boutique.</Text><Text style={styles.dashboardSubtitle}>Un espace pour suivre ton activité commerciale.</Text></View><View style={styles.statsGrid}><View style={styles.statCard}><Text style={styles.statLabel}>Chiffre d’affaires</Text><Text style={styles.statValue}>— FCFA</Text><Text style={styles.statFoot}>À connecter aux ventes</Text></View><View style={styles.statCard}><Text style={styles.statLabel}>Commandes</Text><Text style={styles.statValue}>—</Text><Text style={styles.statFoot}>Aucune donnée réelle</Text></View><View style={styles.statCard}><Text style={styles.statLabel}>Produits</Text><Text style={styles.statValue}>0</Text><Text style={styles.statFoot}>Catalogue vendeur</Text></View><View style={styles.statCard}><Text style={styles.statLabel}>Visites</Text><Text style={styles.statValue}>—</Text><Text style={styles.statFoot}>Statistiques à connecter</Text></View></View><Text style={styles.sectionTitle}>Gestion de la boutique</Text><View style={styles.businessMenu}><Pressable style={styles.businessMenuRow} onPress={() => Alert.alert('Catalogue', 'Le formulaire de publication sera connecté au stockage et à la base de données.')}><Text style={styles.businessMenuIcon}>＋</Text><View style={{ flex: 1 }}><Text style={styles.businessMenuTitle}>Ajouter un produit</Text><Text style={styles.businessMenuText}>Photos, prix, stock, variantes et description.</Text></View><Text style={styles.chevron}>›</Text></Pressable><Pressable style={styles.businessMenuRow} onPress={() => Alert.alert('Mes produits', 'La liste réelle sera chargée depuis la base de données vendeur.')}><Text style={styles.businessMenuIcon}>▦</Text><View style={{ flex: 1 }}><Text style={styles.businessMenuTitle}>Mes produits</Text><Text style={styles.businessMenuText}>Modifier les annonces et gérer le stock.</Text></View><Text style={styles.chevron}>›</Text></Pressable><Pressable style={styles.businessMenuRow} onPress={() => go('orders')}><Text style={styles.businessMenuIcon}>▤</Text><View style={{ flex: 1 }}><Text style={styles.businessMenuTitle}>Commandes et livraisons</Text><Text style={styles.businessMenuText}>Préparation, expédition et retours.</Text></View><Text style={styles.chevron}>›</Text></Pressable><Pressable style={styles.businessMenuRow} onPress={() => Alert.alert('Promotions', 'Les coupons et campagnes nécessitent le service commercial.')}><Text style={styles.businessMenuIcon}>％</Text><View style={{ flex: 1 }}><Text style={styles.businessMenuTitle}>Promotions et coupons</Text><Text style={styles.businessMenuText}>Créer des offres pour les clients.</Text></View><Text style={styles.chevron}>›</Text></Pressable><Pressable style={styles.businessMenuRow} onPress={() => Alert.alert('Messagerie', 'La messagerie nécessite un backend et des règles de sécurité.')}><Text style={styles.businessMenuIcon}>✉</Text><View style={{ flex: 1 }}><Text style={styles.businessMenuTitle}>Messages clients</Text><Text style={styles.businessMenuText}>Échanger avec les acheteurs.</Text></View><Text style={styles.chevron}>›</Text></Pressable></View><ActionButton label="Retour à la boutique" secondary onPress={() => go('home')} /></>
  );


  const openModule = (key: Screen) => go(key);

  const moduleTile = (icon: string, title: string, detail: string, target: Screen, badge?: string) => (
    <Pressable key={target} onPress={() => openModule(target)} style={{ width: width > 760 ? '31.5%' : '48.5%', minHeight: 112, backgroundColor: C.white, borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: C.blue, fontSize: 21, fontWeight: '900' }}>{icon}</Text>
        {badge ? <Text style={{ color: C.gold, fontSize: 8, fontWeight: '900' }}>{badge}</Text> : null}
      </View>
      <Text style={{ color: C.ink, fontSize: 12, fontWeight: '900', marginTop: 9 }}>{title}</Text>
      <Text style={{ color: C.muted, fontSize: 9, lineHeight: 14, marginTop: 4 }}>{detail}</Text>
    </Pressable>
  );

  const moduleHeader = (eyebrow: string, title: string, subtitle: string) => (
    <View style={styles.dashboardTop}>
      <Text style={styles.dashboardEyebrow}>{eyebrow}</Text>
      <Text style={styles.dashboardTitle}>{title}</Text>
      <Text style={styles.dashboardSubtitle}>{subtitle}</Text>
    </View>
  );

  const fieldStyle = { minHeight: 44, borderRadius: 11, backgroundColor: C.soft, borderWidth: 1, borderColor: C.line, paddingHorizontal: 13, color: C.ink, fontSize: 12, marginTop: 8, marginBottom: 10 } as const;
  const panelStyle = { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 12 } as const;
  const labelStyle = { color: C.muted, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 } as const;

  const renderStoreBuilder = () => <>
    {moduleHeader('SHOFT STORES', 'Construis ta boutique.', 'Configure ton identité commerciale et prépare une vitrine cohérente.')}
    <View style={panelStyle}>
      <Text style={labelStyle}>NOM DE LA BOUTIQUE</Text>
      <TextInput value={storeName} onChangeText={setStoreName} style={fieldStyle} placeholder="Nom de ta boutique" placeholderTextColor={C.muted}/>
      <Text style={labelStyle}>DESCRIPTION</Text>
      <TextInput value={storeDescription} onChangeText={setStoreDescription} style={[fieldStyle,{minHeight:90,textAlignVertical:'top',paddingTop:12}]} multiline placeholder="Présente ton activité" placeholderTextColor={C.muted}/>
      <View style={{backgroundColor:C.soft,borderRadius:14,padding:16,borderWidth:1,borderColor:C.line}}>
        <Text style={{color:C.gold,fontSize:8,fontWeight:'900',letterSpacing:1}}>APERÇU DE LA VITRINE</Text>
        <Text style={{color:C.ink,fontSize:22,fontWeight:'900',marginTop:8}}>{storeName || 'Ta boutique'}</Text>
        <Text style={{color:C.muted,fontSize:10,lineHeight:17,marginTop:5}}>{storeDescription}</Text>
        <Text style={{color:C.blue,fontSize:9,fontWeight:'900',marginTop:13}}>{customProducts.length} PRODUIT(S) DANS TON CATALOGUE</Text>
      </View>
      <Pressable onPress={()=>{setStorePublished(!storePublished);Alert.alert(storePublished?'Vitrine repassée en brouillon':'Aperçu activé', 'Ce statut est enregistré uniquement dans cet espace local. La publication publique nécessite un backend et un domaine configurés.');}} style={{backgroundColor:C.blue,borderRadius:11,padding:14,alignItems:'center',marginTop:13}}>
        <Text style={{color:'#FFFFFF',fontWeight:'900',fontSize:11}}>{storePublished?'Désactiver l’aperçu':'Activer l’aperçu local →'}</Text>
      </Pressable>
      <Text style={{color:C.muted,fontSize:9,lineHeight:15,marginTop:10}}>Statut : {storePublished?'Aperçu local activé':'Brouillon'}. La mise en ligne réelle n'est pas disponible sans service de publication.</Text>
    </View>
    <ActionButton label="Gérer mes produits →" onPress={()=>go('products')}/>
  </>;

  const renderProductsManager = () => <>
    {moduleHeader('SHOFT CATALOG', 'Gestion des produits.', 'Ajoute des articles à ton catalogue de travail local.')}
    <View style={panelStyle}>
      <Text style={labelStyle}>NOUVEAU PRODUIT</Text>
      <TextInput value={draftProductName} onChangeText={setDraftProductName} style={fieldStyle} placeholder="Nom du produit" placeholderTextColor={C.muted}/>
      <TextInput value={draftProductPrice} onChangeText={setDraftProductPrice} style={fieldStyle} placeholder="Prix en FCFA" keyboardType="numeric" placeholderTextColor={C.muted}/>
      <TextInput value={draftProductStock} onChangeText={setDraftProductStock} style={fieldStyle} placeholder="Stock initial" keyboardType="numeric" placeholderTextColor={C.muted}/>
      <Pressable style={{backgroundColor:C.blue,borderRadius:11,padding:14,alignItems:'center'}} onPress={async()=>{
  const price=Number(draftProductPrice);
  const stock=Math.max(0,Number(draftProductStock)||0);
  if(!draftProductName.trim()||!Number.isSafeInteger(price)||price<=0){
    Alert.alert('Informations invalides','Entre un nom et un prix valide.');
    return;
  }
  let token=authToken;
  try{
    if(!token && typeof window!=='undefined'){
      const saved=JSON.parse(window.localStorage.getItem('shoft-auth-v1')||'{}');
      token=saved.token||null;
    }
    if(!token){
      Alert.alert('Connexion nécessaire','Crée ton compte vendeur ou connecte-toi avant de publier.');
      return;
    }
    const response=await fetch(`${API_BASE}/api/products`,{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},
      body:JSON.stringify({
        name:draftProductName.trim(),
        description:'',
        category:'Accessoires',
        price,
        stock
      })
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(result.error||'Publication impossible.');
    const refresh=await fetch(`${API_BASE}/api/public/products`);
    if(!refresh.ok) throw new Error('Produit publié, mais actualisation du catalogue impossible.');
    const products=await refresh.json();
    setServerProducts(Array.isArray(products)?products:[]);
    setDraftProductName('');
    setDraftProductPrice('');
    setDraftProductStock('1');
    Alert.alert('Publication réussie','Ton produit est enregistré sur le serveur et ajouté au catalogue.');
  }catch(error){
    Alert.alert('Erreur de publication',error instanceof Error?error.message:'Une erreur est survenue.');
  }
}}><Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'900'}}>＋ Ajouter au catalogue</Text></Pressable>
    </View>
    <Text style={styles.sectionTitle}>Catalogue ({catalog.length})</Text>
    {catalog.slice(-12).reverse().map(item=><View key={item.id} style={[panelStyle,{flexDirection:'row',alignItems:'center',gap:12}]}>
      <Text style={{fontSize:27}}>{item.emoji}</Text><View style={{flex:1}}><Text style={{color:C.ink,fontSize:11,fontWeight:'900'}}>{item.name}</Text><Text style={{color:C.muted,fontSize:9,marginTop:3}}>{item.seller} · Stock {item.stock}</Text></View><Text style={{color:C.blue,fontSize:10,fontWeight:'900'}}>{money(item.price)}</Text>
      {item.id.startsWith('local-')?<Pressable onPress={()=>setCustomProducts(items=>items.filter(p=>p.id!==item.id))}><Text style={{color:C.red,fontSize:10,fontWeight:'900'}}>×</Text></Pressable>:null}
    </View>)}
  </>;

  const renderFinance = () => <>
    {moduleHeader('SHOFT FINANCE', 'Clarté sur chaque mouvement.', 'Un espace de suivi prêt à être relié au registre financier sécurisé.')}
    <View style={styles.statsGrid}>
      {[['Solde disponible','Non connecté'],['En attente','Non connecté'],['Ventes nettes','Non connecté'],['Commissions','3 % configurables']].map(([a,b])=><View key={a} style={styles.statCard}><Text style={styles.statLabel}>{a}</Text><Text style={{color:C.ink,fontSize:15,fontWeight:'900',marginTop:9}}>{b}</Text><Text style={styles.statFoot}>Aucune donnée financière simulée</Text></View>)}
    </View>
    <View style={panelStyle}><Text style={styles.summaryTitle}>Journal financier</Text><Text style={{color:C.muted,fontSize:10,lineHeight:18}}>Aucune transaction réelle disponible. Les soldes, paiements, remboursements et retraits resteront indisponibles tant qu'un prestataire de paiement et un registre serveur vérifiable ne seront pas connectés.</Text></View>
    <View style={panelStyle}><Text style={styles.businessMenuTitle}>Règle de commission SHOFT</Text><Text style={{color:C.gold,fontSize:24,fontWeight:'900',marginTop:8}}>3 %</Text><Text style={{color:C.muted,fontSize:9,lineHeight:15,marginTop:5}}>Commission prévue sur les ventes éligibles. Le calcul définitif doit être appliqué côté serveur et affiché avant validation.</Text></View>
  </>;

  const loadServerOrders = async () => {
    if (!authToken) {
      setServerOrders([]);
      setOrdersError('Connecte-toi pour consulter tes commandes.');
      return;
    }

    setOrdersLoading(true);
    setOrdersError('');

    try {
      const response = await fetch(`${API_BASE}/api/orders`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Chargement des commandes impossible.');
      }

      setServerOrders(Array.isArray(result.orders) ? result.orders : []);
    } catch (error) {
      setOrdersError(error instanceof Error ? error.message : 'Erreur de connexion.');
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (screen === 'orders') loadServerOrders();
  }, [screen, authToken]);
  const renderOrders = () => <>
    {moduleHeader('SHOFT ORDERS', 'Tes commandes.', 'Suivi réel des achats et des ventes enregistrés sur SHOFT.')}

    <View style={panelStyle}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Text style={styles.summaryTitle}>Historique des commandes</Text>
        <Pressable onPress={loadServerOrders}>
          <Text style={{color:C.blue,fontSize:10,fontWeight:'900'}}>Actualiser ↻</Text>
        </Pressable>
      </View>

      {ordersLoading ? <Text style={{color:C.muted,fontSize:11,marginTop:14}}>Chargement des commandes...</Text> : null}

      {ordersError ? <Text style={{color:'#666666',fontSize:11,marginTop:14}}>{ordersError}</Text> : null}

      {!ordersLoading && !ordersError && serverOrders.length === 0
        ? <Text style={{color:C.muted,fontSize:11,lineHeight:19,marginTop:14}}>Aucune commande enregistrée pour le moment.</Text>
        : null}

      {serverOrders.map((order:any) => (
        <View key={order.id} style={{borderTopWidth:1,borderTopColor:C.line,marginTop:13,paddingTop:13}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
            <Text style={{color:C.ink,fontSize:11,fontWeight:'900'}}>#{String(order.id).slice(-8)}</Text>
            <Text style={{color:order.paymentStatus === 'paid' ? '#333333' : C.gold,fontSize:9,fontWeight:'900'}}>
              {order.paymentStatus === 'paid' ? 'PAYÉE' : 'EN ATTENTE DE PAIEMENT'}
            </Text>
          </View>

          <Text style={{color:C.blue,fontSize:9,fontWeight:'900',marginTop:7}}>
            {order.role === 'seller' ? 'COMMANDE REÇUE · VENDEUR' : 'ACHAT · CLIENT'}
          </Text>

          {(order.items || []).map((item:any,index:number) => (
            <View key={`${order.id}-${item.productId}-${index}`} style={{flexDirection:'row',justifyContent:'space-between',marginTop:8}}>
              <Text style={{color:C.ink,fontSize:10,flex:1}}>{item.name} × {item.quantity}</Text>
              <Text style={{color:C.muted,fontSize:10}}>{money(item.lineTotal)}</Text>
            </View>
          ))}

          <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:12}}>
            <Text style={{color:C.muted,fontSize:10}}>Total · {order.currency || 'XAF'}</Text>
            <Text style={{color:C.ink,fontSize:13,fontWeight:'900'}}>{money(order.subtotal)}</Text>
          </View>

          <Text style={{color:C.muted,fontSize:9,marginTop:7}}>
            {order.createdAt ? new Date(order.createdAt).toLocaleString('fr-FR') : 'Date indisponible'}
          </Text>
        </View>
      ))}
    </View>
  </>;

  const renderMarketing = () => <>
    {moduleHeader('SHOFT MARKETING', 'Fais connaître ta boutique.', 'Prépare des campagnes et des offres commerciales.')}
    <View style={panelStyle}><Text style={labelStyle}>NOM DE LA CAMPAGNE</Text><TextInput value={campaignName} onChangeText={setCampaignName} style={fieldStyle} placeholder="Ex. Offre de lancement" placeholderTextColor={C.muted}/><Pressable onPress={()=>{if(!campaignName.trim()){Alert.alert('Nom requis','Donne un nom à ta campagne.');return;}setCampaigns(items=>[campaignName.trim(),...items]);setCampaignName('');Alert.alert('Campagne enregistrée','Brouillon conservé localement. Aucun message publicitaire n’a été envoyé.');}} style={{backgroundColor:C.blue,borderRadius:11,padding:13,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'900'}}>＋ Créer un brouillon</Text></Pressable></View>
    <Text style={styles.sectionTitle}>Brouillons ({campaigns.length})</Text>
    {campaigns.length?campaigns.map((name,i)=><View key={`${name}-${i}`} style={panelStyle}><Text style={{color:C.ink,fontSize:11,fontWeight:'900'}}>{name}</Text><Text style={{color:C.gold,fontSize:8,fontWeight:'900',marginTop:5}}>BROUILLON LOCAL</Text></View>):<View style={panelStyle}><Text style={{color:C.muted,fontSize:10}}>Aucune campagne préparée.</Text></View>}
  </>;

  const renderTeam = () => <>
    {moduleHeader('SHOFT TEAM', 'Ton équipe.', 'Prépare les accès collaborateurs avant activation des permissions serveur.')}
    <View style={panelStyle}><Text style={labelStyle}>E-MAIL DU COLLABORATEUR</Text><TextInput value={teamEmail} onChangeText={setTeamEmail} style={fieldStyle} placeholder="collaborateur@exemple.com" autoCapitalize="none" keyboardType="email-address" placeholderTextColor={C.muted}/><Pressable onPress={()=>{const e=teamEmail.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){Alert.alert('Adresse invalide','Saisis une adresse e-mail valide.');return;}setTeamMembers(items=>items.includes(e)?items:[...items,e]);setTeamEmail('');Alert.alert('Membre ajouté au brouillon','Aucune invitation réelle n’a été envoyée.');}} style={{backgroundColor:C.blue,borderRadius:11,padding:13,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'900'}}>＋ Ajouter au brouillon</Text></Pressable></View>
    {teamMembers.map(email=><View key={email} style={[panelStyle,{flexDirection:'row',alignItems:'center'}]}><Text style={{color:C.ink,fontSize:10,flex:1}}>{email}</Text><Text style={{color:C.gold,fontSize:8,fontWeight:'900'}}>À INVITER</Text><Pressable onPress={()=>setTeamMembers(items=>items.filter(v=>v!==email))}><Text style={{color:C.red,marginLeft:12}}>×</Text></Pressable></View>)}
  </>;

  const renderAnalytics = () => <>
    {moduleHeader('SHOFT ANALYTICS', 'Comprendre ton activité.', 'Les indicateurs seront calculés à partir des événements et ventes confirmés.')}
    <View style={styles.statsGrid}>{[['Chiffre d’affaires','—'],['Conversion','—'],['Panier moyen','—'],['Clients actifs','—'],['Produits populaires','—'],['Visites boutique','—']].map(([a,b])=><View key={a} style={styles.statCard}><Text style={styles.statLabel}>{a}</Text><Text style={styles.statValue}>{b}</Text><Text style={styles.statFoot}>En attente des données serveur</Text></View>)}</View>
    <View style={panelStyle}><Text style={styles.summaryTitle}>Pourquoi aucun graphique ?</Text><Text style={{color:C.muted,fontSize:10,lineHeight:18}}>Un tableau de bord fiable doit utiliser des données réelles, datées et rapprochées. Aucun chiffre de démonstration n’est présenté comme une performance commerciale.</Text></View>
  </>;

  const renderDelivery = () => <>
    {moduleHeader('SHOFT DELIVERY', 'Livraison maîtrisée.', 'Prépare les expéditions et le suivi transporteur.')}
    {['Zones et tarifs de livraison','Transporteurs et intégrations','Étiquettes et suivi colis','Retours et incidents'].map((v,i)=><View key={v} style={[panelStyle,{flexDirection:'row',alignItems:'center'}]}><Text style={{color:C.blue,fontSize:20,width:38}}>{['⌖','⇄','▤','↩'][i]}</Text><View style={{flex:1}}><Text style={{color:C.ink,fontSize:11,fontWeight:'900'}}>{v}</Text><Text style={{color:C.muted,fontSize:9,marginTop:3}}>Configuration requise</Text></View><Text style={{color:C.gold,fontSize:8,fontWeight:'900'}}>À CONFIGURER</Text></View>)}
  </>;

  const renderApps = () => <>
    {moduleHeader('SHOFT APPS', 'Un écosystème extensible.', 'Les intégrations seront installables avec consentement et permissions explicites.')}
    {['Comptabilité','Marketing & fidélité','Transport & livraison','Gestion de stock','Canaux de vente','Service client'].map((v,i)=><View key={v} style={[panelStyle,{flexDirection:'row',alignItems:'center'}]}><Text style={{fontSize:20,color:C.blue,width:38}}>{['▤','✦','➜','▦','◎','✉'][i]}</Text><Text style={{color:C.ink,fontSize:11,fontWeight:'800',flex:1}}>{v}</Text><Text style={{color:C.muted,fontSize:8,fontWeight:'900'}}>CATALOGUE À VENIR</Text></View>)}
  </>;

  const renderAI = () => <>
    {moduleHeader('SHOFT AI', 'Ton copilote commercial.', 'Une interface de préparation ; aucune IA externe ni analyse serveur n’est encore connectée.')}
    <View style={panelStyle}><Text style={{color:C.gold,fontSize:10,fontWeight:'900'}}>ASSISTANT SHOFT</Text><Text style={{color:C.ink,fontSize:16,fontWeight:'900',marginTop:9}}>Des décisions fondées sur tes données.</Text><Text style={{color:C.muted,fontSize:10,lineHeight:18,marginTop:7}}>Quand le moteur IA sera connecté, il pourra aider à rédiger des fiches produits, résumer les ventes, repérer les ruptures de stock et préparer des campagnes. Il ne devra jamais inventer de chiffres ni exécuter une action sensible sans validation.</Text><Text style={{color:C.gold,fontSize:8,fontWeight:'900',marginTop:12}}>CONNEXION IA NON CONFIGURÉE</Text></View>
    <ActionButton label="Gérer le catalogue →" onPress={()=>go('products')}/>
    <ActionButton label="Préparer une campagne →" onPress={()=>go('marketing')} secondary/>
  </>;

  const renderSellerHub = () => <>
    {moduleHeader('SHOFT BUSINESS', 'Le centre de ton commerce.', 'Tous les outils essentiels pour créer, gérer et développer ton entreprise.')}
    <View style={styles.statsGrid}>
      <View style={styles.statCard}><Text style={styles.statLabel}>Produits au catalogue</Text><Text style={styles.statValue}>{catalog.length}</Text><Text style={styles.statFoot}>Catalogue de démonstration + local</Text></View>
      <View style={styles.statCard}><Text style={styles.statLabel}>Brouillons marketing</Text><Text style={styles.statValue}>{campaigns.length}</Text><Text style={styles.statFoot}>Enregistrés sur cet appareil</Text></View>
      <View style={styles.statCard}><Text style={styles.statLabel}>Commandes confirmées</Text><Text style={styles.statValue}>—</Text><Text style={styles.statFoot}>Backend requis</Text></View>
      <View style={styles.statCard}><Text style={styles.statLabel}>Revenus</Text><Text style={styles.statValue}>—</Text><Text style={styles.statFoot}>Aucun solde simulé</Text></View>
    </View>
    <Text style={styles.sectionTitle}>Tous les outils SHOFT</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'}}>
      {moduleTile('▣','Ma boutique','Identité, description et aperçu.','store')}
      {moduleTile('▦','Produits & stocks','Catalogue, prix et quantités.','products')}
      {moduleTile('▤','Commandes','Préparation, suivi et retours.','orders')}
      {moduleTile('◈','Finance','Soldes et registre de transactions.','finance')}
      {moduleTile('％','Marketing','Promotions et campagnes.','marketing')}
      {moduleTile('⌁','Analytics','Indicateurs et rapports.','analytics')}
      {moduleTile('➜','Livraison','Zones, transporteurs et colis.','delivery')}
      {moduleTile('♙','Équipe','Collaborateurs et rôles.','team')}
      {moduleTile('◇','Applications','Extensions et intégrations.','apps')}
      {moduleTile('✦','SHOFT AI','Assistant de gestion commerciale.','ai','BÊTA')}
    </View>
  </>;

  const renderAdmin = () => (
    <><View style={styles.dashboardTop}><Text style={styles.dashboardEyebrow}>SHOFT ADMIN · APERÇU</Text><Text style={styles.dashboardTitle}>Centre de contrôle.</Text><Text style={styles.dashboardSubtitle}>Vue d’ensemble des modules d’administration.</Text></View><View style={styles.statsGrid}><View style={styles.statCard}><Text style={styles.statLabel}>Utilisateurs</Text><Text style={styles.statValue}>—</Text><Text style={styles.statFoot}>Données serveur requises</Text></View><View style={styles.statCard}><Text style={styles.statLabel}>Vendeurs</Text><Text style={styles.statValue}>—</Text><Text style={styles.statFoot}>Vérification requise</Text></View><View style={styles.statCard}><Text style={styles.statLabel}>Annonces</Text><Text style={styles.statValue}>{catalog.length}</Text><Text style={styles.statFoot}>Catalogue local</Text></View><View style={styles.statCard}><Text style={styles.statLabel}>Signalements</Text><Text style={styles.statValue}>—</Text><Text style={styles.statFoot}>Modération à connecter</Text></View></View><View style={styles.businessMenu}>{[['♙','Utilisateurs et rôles','Gestion des comptes et permissions.'],['✓','Vérification vendeurs','Contrôle des boutiques et justificatifs.'],['▦','Modération des produits','Examen des annonces et contenus.'],['▤','Commandes et remboursements','Suivi des transactions et litiges.'],['％','Commissions et promotions','Paramètres commerciaux de la plateforme.'],['⚑','Signalements et sécurité','Traitement des alertes et abus.']].map(([icon, title, desc]) => <Pressable key={title} style={styles.businessMenuRow} onPress={() => Alert.alert(title, 'Ce module nécessite une API administrateur sécurisée et des permissions vérifiées côté serveur.')}><Text style={styles.businessMenuIcon}>{icon}</Text><View style={{ flex: 1 }}><Text style={styles.businessMenuTitle}>{title}</Text><Text style={styles.businessMenuText}>{desc}</Text></View><Text style={styles.chevron}>›</Text></Pressable>)}</View><Text style={styles.demoNote}>Cet aperçu n’accorde aucun droit administrateur. Les accès sensibles doivent être vérifiés côté serveur, jamais uniquement dans l’application.</Text><ActionButton label="Retour à la boutique" secondary onPress={() => go('home')} /></>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Pressable onPress={() => go('home')} style={styles.brandBlock}><View style={styles.logoMark}><Text style={styles.logoCrown}>♛</Text></View><View><Text style={styles.brandName}>SHOFT</Text><Text style={styles.brandTagline}>MARKETPLACE</Text></View></Pressable>
        {width > 760 ? <View style={styles.desktopLinks}>{[['Accueil','home'],['Découvrir','explore'],['Business','seller']].map(([label, target]) => <Pressable key={target} onPress={() => go(target as Screen)}><Text style={[styles.desktopLink, screen === target && styles.desktopLinkActive]}>{label}</Text></Pressable>)}</View> : null}
        <View style={styles.headerActions}><Pressable style={styles.headerIconButton} onPress={() => setNoticeOpen(true)}><Text style={styles.headerActionGlyph}>♧</Text><View style={styles.notificationDot}/></Pressable><Pressable style={styles.headerIconButton} onPress={() => go('favorites')}><Text style={styles.headerActionGlyph}>♡</Text></Pressable><Pressable style={styles.cartHeaderButton} onPress={() => go('cart')}><Text style={styles.cartHeaderGlyph}>🛒</Text>{cartCount > 0 ? <View style={styles.cartCount}><Text style={styles.cartCountText}>{cartCount}</Text></View> : null}</Pressable><Pressable style={styles.profileHeaderButton} onPress={() => go('profile')}><Text style={styles.profileHeaderGlyph}>S</Text></Pressable></View>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.contentInner}>
          {screen === 'home' ? renderHome() : null}
          {screen === 'explore' ? renderExplore() : null}
          {screen === 'favorites' ? renderFavorites() : null}
          {screen === 'cart' ? renderCart() : null}
          {screen === 'profile' ? renderProfile() : null}
          {screen === 'seller' ? renderSellerHub() : null}
          {screen === 'admin' ? renderAdmin() : null}
          {screen === 'store' ? renderStoreBuilder() : null}
          {screen === 'products' ? renderProductsManager() : null}
          {screen === 'orders' ? renderOrders() : null}
          {screen === 'finance' ? renderFinance() : null}
          {screen === 'marketing' ? renderMarketing() : null}
          {screen === 'analytics' ? renderAnalytics() : null}
          {screen === 'delivery' ? renderDelivery() : null}
          {screen === 'team' ? renderTeam() : null}
          {screen === 'apps' ? renderApps() : null}
          {screen === 'ai' ? renderAI() : null}
          <View style={styles.footer}><View style={styles.footerTop}><View style={styles.footerBrand}><View style={styles.footerLogo}><Text style={styles.footerLogoText}>♛</Text></View><View><Text style={styles.footerBrandName}>SHOFT</Text><Text style={styles.footerBrandTag}>Le marketplace nouvelle génération.</Text></View></View><Text style={styles.footerCopy}>© SHOFT · 2026</Text></View><View style={styles.footerLinks}><Pressable onPress={() => Alert.alert('À propos', 'SHOFT réunit acheteurs et vendeurs dans un même marketplace.')}><Text style={styles.footerLink}>À propos</Text></Pressable><Pressable onPress={() => Alert.alert('Aide', 'Le centre d’aide sera bientôt disponible.')}><Text style={styles.footerLink}>Centre d’aide</Text></Pressable><Pressable onPress={() => Alert.alert('Confidentialité', 'Les pages légales doivent être finalisées avant la mise en production.')}><Text style={styles.footerLink}>Confidentialité</Text></Pressable></View></View>
        </View>
      </ScrollView>
      <View style={styles.bottomNav}>
        {([{ key: 'home', icon: '⌂', label: 'Accueil' }, { key: 'explore', icon: '⌕', label: 'Découvrir' }, { key: 'favorites', icon: '♡', label: 'Favoris' }, { key: 'cart', icon: '🛒', label: 'Panier' }, { key: 'profile', icon: '♙', label: 'Profil' }] as { key: Screen; icon: string; label: string }[]).map((item) => <Pressable key={item.key} onPress={() => go(item.key)} style={styles.navItem}><View style={styles.navIconWrap}><Text style={[styles.navIcon, screen === item.key && styles.navIconActive]}>{item.icon}</Text>{item.key === 'cart' && cartCount > 0 ? <View style={styles.navBadge}><Text style={styles.navBadgeText}>{cartCount}</Text></View> : null}</View><Text style={[styles.navLabel, screen === item.key && styles.navLabelActive]}>{item.label}</Text></Pressable>)}
      </View>
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalBackdrop}><View style={[styles.productModal, width > 760 && styles.productModalWide]}><View style={styles.modalHeader}><Text style={styles.modalEyebrow}>FICHE PRODUIT</Text><Pressable onPress={() => setSelected(null)} style={styles.modalClose}><Text style={styles.modalCloseText}>×</Text></Pressable></View>{selected ? <ScrollView showsVerticalScrollIndicator={false}><View style={styles.modalProductVisual}><Text style={styles.modalProductEmoji}>{selected.emoji}</Text></View><Text style={styles.modalCategory}>{selected.category} · {selected.location}</Text><Text style={styles.modalProductName}>{selected.name}</Text><View style={styles.ratingRow}><Text style={styles.star}>★</Text><Text style={styles.ratingText}>{selected.rating.toFixed(1)}</Text><Text style={styles.reviewText}>({selected.reviews} avis)</Text></View><Text style={styles.modalProductPrice}>{money(selected.price)}</Text>{selected.oldPrice ? <Text style={styles.modalOldPrice}>{money(selected.oldPrice)}</Text> : null}<Text style={styles.modalDescription}>{selected.description}</Text><View style={styles.sellerMini}><View style={styles.sellerMiniAvatar}><Text style={styles.sellerMiniInitial}>{selected.seller.slice(0,1)}</Text></View><View style={{ flex: 1 }}><Text style={styles.sellerMiniName}>{selected.seller}</Text><Text style={styles.sellerMiniMeta}>Boutique · {selected.location}</Text></View><Text style={styles.verified}>✓</Text></View>{selected.colors?.length ? <><Text style={styles.optionLabel}>Couleur : {selectedColor}</Text><View style={styles.optionRail}>{selected.colors.map((color) => <Pressable key={color} onPress={() => setSelectedColor(color)} style={[styles.optionChip, selectedColor === color && styles.optionChipActive]}><Text style={[styles.optionText, selectedColor === color && styles.optionTextActive]}>{color}</Text></Pressable>)}</View></> : null}{selected.sizes?.length ? <><Text style={styles.optionLabel}>Taille : {selectedSize}</Text><View style={styles.optionRail}>{selected.sizes.map((size) => <Pressable key={size} onPress={() => setSelectedSize(size)} style={[styles.optionChip, selectedSize === size && styles.optionChipActive]}><Text style={[styles.optionText, selectedSize === size && styles.optionTextActive]}>{size}</Text></Pressable>)}</View></> : null}<View style={styles.stockRow}><Text style={styles.stockDot}/><Text style={styles.stockText}>{selected.stock > 0 ? `${selected.stock} article(s) annoncés en stock` : 'Rupture de stock'}</Text></View><View style={styles.modalActions}><View style={{ flex: 1 }}><ActionButton label="Ajouter au panier" onPress={() => { addToCart(selected.id); setSelected(null); }} /></View><Pressable style={styles.modalHeart} onPress={() => toggleFavorite(selected.id)}><Text style={[styles.modalHeartText, favorites.includes(selected.id) && styles.heartSelected]}>{favorites.includes(selected.id) ? '♥' : '♡'}</Text></Pressable></View><Pressable style={styles.contactSeller} onPress={() => Alert.alert('Contacter le vendeur', 'La messagerie vendeur sera activée après connexion du service de conversation.')}><Text style={styles.contactSellerText}>✉  Contacter le vendeur</Text></Pressable></ScrollView> : null}</View></View>
      </Modal>
      <Modal visible={noticeOpen} transparent animationType="fade" onRequestClose={() => setNoticeOpen(false)}><Pressable style={styles.modalBackdrop} onPress={() => setNoticeOpen(false)}><View style={styles.noticeModal}><Text style={styles.modalEyebrow}>CENTRE DE NOTIFICATIONS</Text><Text style={styles.noticeTitle}>Tout est à jour</Text><Text style={styles.noticeBody}>Tes notifications apparaîtront ici lorsque le service de notifications SHOFT sera connecté.</Text><ActionButton label="Compris" onPress={() => setNoticeOpen(false)} /></View></Pressable></Modal>
      <Modal visible={compareOpen} transparent animationType="slide" onRequestClose={() => setCompareOpen(false)}><View style={styles.modalBackdrop}><View style={styles.noticeModal}><View style={styles.compareHeader}><Text style={styles.noticeTitle}>Comparer les produits</Text><Pressable onPress={() => setCompareOpen(false)}><Text style={styles.modalCloseText}>×</Text></Pressable></View>{comparedProducts.length < 2 ? <Text style={styles.noticeBody}>Sélectionne au moins deux produits avec le bouton ⇄ pour les comparer (maximum trois).</Text> : comparedProducts.map((product) => <View key={product.id} style={styles.compareLine}><Text style={styles.compareEmoji}>{product.emoji}</Text><View style={{ flex: 1 }}><Text style={styles.compareName}>{product.name}</Text><Text style={styles.compareMeta}>{product.category} · ★ {product.rating}</Text></View><Text style={styles.comparePrice}>{money(product.price)}</Text></View>)}<ActionButton label="Fermer" onPress={() => setCompareOpen(false)} /></View></View></Modal>
      {compare.length > 0 && screen !== 'cart' ? <Pressable style={styles.compareFloating} onPress={() => setCompareOpen(true)}><Text style={styles.compareFloatingText}>⇄ Comparer ({compare.length}/3)</Text></Pressable> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.page },
  header: { minHeight: 76, backgroundColor: 'rgba(255,255,255,0.88)', borderBottomWidth: 1, borderBottomColor: 'rgba(220,224,228,0.8)', paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 2 },
  brandBlock: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoMark: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#262626', alignItems: 'center', justifyContent: 'center' },
  logoCrown: { color: C.white, fontSize: 27 },
  brandName: { color: C.ink, fontSize: 22, fontWeight: '900', letterSpacing: 2 },
  brandTagline: { color: C.muted, fontSize: 8, letterSpacing: 2, fontWeight: '800', marginTop: -2 },
  desktopLinks: { flexDirection: 'row', alignItems: 'center', gap: 30 },
  desktopLink: { color: C.muted, fontSize: 13, fontWeight: '700', paddingVertical: 10 },
  desktopLinkActive: { color: C.blue },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  headerIconButton: { width: 39, height: 39, borderRadius: 13, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  headerActionGlyph: { fontSize: 21, color: C.ink },
  notificationDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.red, position: 'absolute', top: 8, right: 8 },
  cartHeaderButton: { width: 42, height: 39, borderRadius: 13, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cartHeaderGlyph: { fontSize: 18 },
  cartCount: { position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  cartCountText: { color: C.white, fontSize: 9, fontWeight: '900' },
  profileHeaderButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#E8E8E8', alignItems: 'center', justifyContent: 'center' },
  profileHeaderGlyph: { color: C.ink, fontWeight: '900', fontSize: 16 },
  scroll: { flex: 1 },
  content: { paddingTop: 28, paddingBottom: 52 },
  contentInner: { width: '100%', maxWidth: 1240, alignSelf: 'center' },
  welcomeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, marginBottom: 22 },
  eyebrow: { color: C.blue, fontSize: 9, letterSpacing: 1.7, fontWeight: '900', marginBottom: 8 },
  welcomeTitle: { color: C.ink, fontSize: 29, fontWeight: '900', letterSpacing: -0.7 },
  welcomeSubtitle: { color: C.muted, fontSize: 13, lineHeight: 20, marginTop: 7, maxWidth: 500 },
  welcomeMark: { width: 58, height: 58, borderRadius: 19, backgroundColor: C.dark, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  welcomeMarkText: { color: C.gold, fontSize: 30, fontWeight: '900' },
  hero: { minHeight: 265, borderRadius: 24, backgroundColor: '#EAEAEA', padding: 29, flexDirection: 'row', overflow: 'hidden', justifyContent: 'space-between', position: 'relative', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  heroContent: { flex: 1, zIndex: 1, maxWidth: 490 },
  heroPill: { alignSelf: 'flex-start', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  heroPillText: { color: '#555555', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  heroTitle: { color: C.ink, fontSize: 37, lineHeight: 42, fontWeight: '900', marginTop: 14, letterSpacing: -0.8 },
  heroText: { color: '#666666', fontSize: 12, lineHeight: 19, marginTop: 10, maxWidth: 330 },
  actionButton: { backgroundColor: C.blue, minHeight: 44, borderRadius: 12, paddingHorizontal: 17, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', marginTop: 17 },
  actionButtonSecondary: { backgroundColor: C.pale, borderWidth: 1, borderColor: '#E5E5E5' },
  actionButtonCompact: { minHeight: 38, paddingHorizontal: 14, marginTop: 15 },
  actionButtonText: { color: C.white, fontSize: 11, fontWeight: '900' },
  actionButtonTextSecondary: { color: C.blue },
  actionButtonTextCompact: { fontSize: 10 },
  heroArtwork: { width: '37%', minWidth: 130, alignItems: 'center', justifyContent: 'center' },
  heroBag: { fontSize: 94, zIndex: 1 },
  heroOrb: { width: 205, height: 205, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.58)', position: 'absolute', right: -12, top: 28 },
  trustStrip: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', backgroundColor: C.white, borderRadius: 16, paddingVertical: 15, paddingHorizontal: 7, marginTop: 13, borderWidth: 1, borderColor: C.line },
  trustItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 5, marginVertical: 3 },
  trustIcon: { color: C.green, fontWeight: '900', fontSize: 14, marginRight: 7 },
  trustLabel: { color: C.muted, fontSize: 10, fontWeight: '700' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 31, marginBottom: 15 },
  sectionEyebrow: { fontSize: 8, color: C.blue, letterSpacing: 1.5, fontWeight: '900', marginBottom: 5 },
  sectionTitle: { color: C.ink, fontSize: 20, fontWeight: '900' },
  seeAll: { color: C.blue, fontSize: 11, fontWeight: '900', paddingBottom: 3 },
  homeCategoryRail: { paddingBottom: 2 },
  homeCategory: { width: 82, alignItems: 'center', marginRight: 12 },
  homeCategoryIcon: { width: 62, height: 62, borderRadius: 21, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  homeCategoryEmoji: { color: C.blue, fontSize: 25, fontWeight: '800' },
  homeCategoryName: { color: C.muted, fontSize: 10, fontWeight: '700', marginTop: 8, textAlign: 'center' },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  productCard: { backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: 'hidden', marginBottom: 13, position: 'relative' },
  productImageArea: { height: 132, backgroundColor: '#F1F1F1', alignItems: 'center', justifyContent: 'center' },
  productImageCircle: { width: 82, height: 82, borderRadius: 29, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  productEmoji: { fontSize: 43 },
  productBadge: { position: 'absolute', left: 9, top: 9, backgroundColor: '#F0F0F0', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 5 },
  productBadgeText: { color: C.blue, fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  heartButton: { position: 'absolute', top: 9, right: 9, width: 30, height: 30, borderRadius: 15, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  heartText: { color: '#707070', fontSize: 19 },
  heartSelected: { color: C.red },
  productBody: { padding: 11 },
  productCategory: { color: C.blue, fontSize: 8, fontWeight: '900', letterSpacing: 0.9, textTransform: 'uppercase' },
  productName: { color: C.ink, fontSize: 12, fontWeight: '800', marginTop: 5 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  star: { color: C.gold, fontSize: 12, marginRight: 3 },
  ratingText: { color: C.ink, fontSize: 10, fontWeight: '800' },
  reviewText: { color: C.muted, fontSize: 9, marginLeft: 4 },
  productPrice: { color: C.blue, fontSize: 12, fontWeight: '900', marginTop: 7 },
  oldPrice: { color: '#777777', fontSize: 9, textDecorationLine: 'line-through', marginTop: 2 },
  sellerLine: { color: C.muted, fontSize: 8, marginTop: 6 },
  productActions: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  addCartButton: { flex: 1, height: 34, borderRadius: 9, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' },
  addCartText: { color: C.blue, fontSize: 9, fontWeight: '900' },
  compareButton: { width: 34, height: 34, borderRadius: 9, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  compareButtonActive: { backgroundColor: C.dark, borderColor: C.dark },
  compareText: { color: C.muted, fontSize: 16, fontWeight: '800' },
  compareTextActive: { color: C.white },
  shopGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  shopCard: { flexGrow: 1, flexBasis: '46%', minWidth: 220, flexDirection: 'row', alignItems: 'center', padding: 13, backgroundColor: 'rgba(255,255,255,0.78)', borderRadius: 16, borderWidth: 1, borderColor: C.line },
  shopAvatar: { width: 43, height: 43, borderRadius: 14, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  shopInitials: { color: C.blue, fontSize: 12, fontWeight: '900' },
  shopInfo: { flex: 1 },
  shopTitleLine: { flexDirection: 'row', alignItems: 'center' },
  shopName: { color: C.ink, fontSize: 11, fontWeight: '900' },
  verified: { color: C.green, fontWeight: '900', fontSize: 11, marginLeft: 5 },
  shopCategory: { color: C.muted, fontSize: 9, marginTop: 3 },
  shopMeta: { color: C.muted, fontSize: 8, marginTop: 5 },
  shopArrow: { color: C.muted, fontSize: 23, marginLeft: 6 },
  sellerBanner: { marginTop: 28, padding: 22, borderRadius: 21, backgroundColor: '#EAEAEA', flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  sellerBannerEyebrow: { color: '#666666', fontSize: 8, fontWeight: '900', letterSpacing: 1.6 },
  sellerBannerTitle: { color: C.ink, fontSize: 20, lineHeight: 25, fontWeight: '900', marginTop: 8, maxWidth: 430 },
  sellerBannerText: { color: '#666666', fontSize: 11, lineHeight: 18, marginTop: 7, maxWidth: 420 },
  sellerBannerEmoji: { fontSize: 60, marginLeft: 10 },
  pageIntro: { marginTop: 7, marginBottom: 18 },
  pageTitle: { color: C.ink, fontSize: 29, fontWeight: '900', letterSpacing: -0.5 },
  pageSubtitle: { color: C.muted, fontSize: 12, lineHeight: 19, marginTop: 6 },
  searchBox: { height: 51, flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderRadius: 13, paddingHorizontal: 13, borderWidth: 1, borderColor: C.line },
  searchGlyph: { color: C.muted, fontSize: 25 },
  searchInput: { flex: 1, color: C.ink, fontSize: 12, marginLeft: 9, paddingVertical: 5 },
  clearSearch: { color: C.muted, fontSize: 22, paddingHorizontal: 5 },
  categoryRail: { paddingTop: 13, paddingBottom: 4 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, marginRight: 7 },
  categoryChipActive: { backgroundColor: C.blue, borderColor: C.blue },
  categoryChipIcon: { color: C.muted, fontSize: 12, marginRight: 6 },
  categoryChipText: { color: C.muted, fontSize: 9, fontWeight: '800' },
  categoryChipTextActive: { color: C.white },
  filterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 13 },
  resultsText: { color: C.muted, fontSize: 10, fontWeight: '700' },
  sortControl: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 9, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  sortControlText: { color: C.ink, fontSize: 9, fontWeight: '800' },
  emptyCard: { backgroundColor: C.white, borderRadius: 18, padding: 27, alignItems: 'center', marginTop: 12, borderWidth: 1, borderColor: C.line },
  emptyIcon: { fontSize: 39, color: C.blue, marginBottom: 10 },
  emptyTitle: { color: C.ink, fontSize: 16, fontWeight: '900' },
  emptyText: { color: C.muted, fontSize: 11, lineHeight: 18, textAlign: 'center', marginTop: 7, maxWidth: 300 },
  cartLine: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 11, marginBottom: 10 },
  cartProductIcon: { width: 70, height: 70, borderRadius: 14, backgroundColor: '#F1F1F1', alignItems: 'center', justifyContent: 'center' },
  cartProductInfo: { flex: 1, marginLeft: 12 },
  cartProductName: { color: C.ink, fontSize: 12, fontWeight: '900' },
  cartSeller: { color: C.muted, fontSize: 9, marginTop: 3 },
  cartPrice: { color: C.blue, fontSize: 11, fontWeight: '900', marginTop: 6 },
  quantityControls: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  quantityButton: { width: 27, height: 27, borderRadius: 8, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' },
  quantityButtonText: { color: C.blue, fontSize: 16, fontWeight: '900' },
  quantityValue: { color: C.ink, fontSize: 11, fontWeight: '900' },
  removeItem: { color: C.red, fontSize: 9, fontWeight: '800', padding: 5 },
  summaryCard: { backgroundColor: C.white, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: C.line, marginTop: 8 },
  summaryTitle: { color: C.ink, fontSize: 16, fontWeight: '900', marginBottom: 12 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 6 },
  summaryLabel: { color: C.muted, fontSize: 11 },
  summaryValue: { color: C.ink, fontSize: 11, fontWeight: '800' },
  couponRow: { flexDirection: 'row', marginTop: 12, gap: 7 },
  couponInput: { flex: 1, height: 41, borderRadius: 9, backgroundColor: C.soft, paddingHorizontal: 11, color: C.ink, fontSize: 11 },
  couponButton: { backgroundColor: C.pale, borderRadius: 9, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' },
  couponButtonText: { color: C.blue, fontSize: 10, fontWeight: '900' },
  summaryDivider: { height: 1, backgroundColor: C.line, marginVertical: 13 },
  totalLabel: { color: C.ink, fontSize: 13, fontWeight: '900' },
  totalValue: { color: C.blue, fontSize: 18, fontWeight: '900' },
  checkoutNotice: { color: C.muted, fontSize: 9, lineHeight: 15, marginTop: 10, textAlign: 'center' },
  profileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderRadius: 17, padding: 17, borderWidth: 1, borderColor: C.line, marginBottom: 14 },
  profileAvatar: { width: 55, height: 55, borderRadius: 18, backgroundColor: C.dark, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  profileAvatarText: { color: C.gold, fontSize: 26, fontWeight: '900' },
  profileName: { color: C.ink, fontSize: 13, fontWeight: '900' },
  profileCaption: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  menuCard: { backgroundColor: C.white, borderRadius: 17, paddingHorizontal: 15, borderWidth: 1, borderColor: C.line },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line },
  menuIcon: { width: 33, color: C.blue, fontSize: 17 },
  menuLabel: { flex: 1, color: C.ink, fontSize: 11, fontWeight: '800' },
  menuValue: { color: C.muted, fontSize: 10, marginRight: 9 },
  chevron: { color: '#777777', fontSize: 22 },
  roleCards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  roleCard: { flex: 1, minWidth: 145, backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 15 },
  roleIcon: { fontSize: 24 },
  roleTitle: { color: C.ink, fontSize: 12, fontWeight: '900', marginTop: 9 },
  roleText: { color: C.muted, fontSize: 9, lineHeight: 15, marginTop: 5 },
  roleLink: { color: C.blue, fontSize: 9, fontWeight: '900', marginTop: 10 },
  demoNote: { color: C.muted, fontSize: 9, lineHeight: 15, marginTop: 13, marginBottom: 13 },
  dashboardTop: { backgroundColor: '#EAEAEA', borderRadius: 20, padding: 22, marginBottom: 14 },
  dashboardEyebrow: { color: '#666666', fontSize: 9, letterSpacing: 1.5, fontWeight: '900' },
  dashboardTitle: { color: C.ink, fontSize: 26, fontWeight: '900', marginTop: 9 },
  dashboardSubtitle: { color: '#666666', fontSize: 11, marginTop: 6 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 22 },
  statCard: { width: '48.5%', backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 13, marginBottom: 9 },
  statLabel: { color: C.muted, fontSize: 9, fontWeight: '700' },
  statValue: { color: C.ink, fontSize: 20, fontWeight: '900', marginTop: 8 },
  statFoot: { color: C.muted, fontSize: 8, marginTop: 4 },
  businessMenu: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, marginTop: 12, marginBottom: 16 },
  businessMenuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  businessMenuIcon: { width: 38, color: C.blue, fontSize: 19 },
  businessMenuTitle: { color: C.ink, fontSize: 11, fontWeight: '900' },
  businessMenuText: { color: C.muted, fontSize: 9, marginTop: 4, lineHeight: 14 },
  footer: { marginTop: 32, paddingTop: 20, borderTopWidth: 1, borderTopColor: C.line },
  footerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  footerBrand: { flexDirection: 'row', alignItems: 'center' },
  footerLogo: { width: 34, height: 34, borderRadius: 11, backgroundColor: C.dark, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  footerLogoText: { color: C.gold, fontSize: 21 },
  footerBrandName: { color: C.ink, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
  footerBrandTag: { color: C.muted, fontSize: 8, marginTop: 2 },
  footerCopy: { color: C.muted, fontSize: 9, marginTop: 10 },
  footerLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 19, marginTop: 17 },
  footerLink: { color: C.muted, fontSize: 9 },
  bottomNav: { minHeight: 68, backgroundColor: 'rgba(255,255,255,0.94)', borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 4 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 7 },
  navIconWrap: { position: 'relative' },
  navIcon: { color: '#777777', fontSize: 21 },
  navIconActive: { color: C.blue, fontWeight: '900' },
  navLabel: { color: '#777777', fontSize: 8, marginTop: 3 },
  navLabelActive: { color: C.blue, fontWeight: '900' },
  navBadge: { position: 'absolute', top: -5, right: -10, minWidth: 15, height: 15, borderRadius: 8, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  navBadgeText: { color: C.white, fontSize: 8, fontWeight: '900' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(16,16,16,0.56)', justifyContent: 'flex-end' },
  productModal: { maxHeight: '92%', backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 19, paddingTop: 17, paddingBottom: 24 },
  productModalWide: { width: 560, alignSelf: 'center', borderRadius: 24, marginBottom: 30, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalEyebrow: { color: C.blue, fontSize: 8, fontWeight: '900', letterSpacing: 1.5 },
  modalClose: { width: 31, height: 31, borderRadius: 16, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  modalCloseText: { color: C.ink, fontSize: 22 },
  modalProductVisual: { height: 165, backgroundColor: '#F1F1F1', borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  modalProductEmoji: { fontSize: 78 },
  modalCategory: { color: C.blue, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  modalProductName: { color: C.ink, fontSize: 22, fontWeight: '900', marginTop: 5 },
  modalProductPrice: { color: C.blue, fontSize: 19, fontWeight: '900', marginTop: 10 },
  modalOldPrice: { color: '#777777', fontSize: 10, textDecorationLine: 'line-through', marginTop: 2 },
  modalDescription: { color: C.muted, fontSize: 11, lineHeight: 18, marginTop: 12 },
  sellerMini: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.soft, borderRadius: 12, padding: 10, marginTop: 15 },
  sellerMiniAvatar: { width: 34, height: 34, borderRadius: 11, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  sellerMiniInitial: { color: C.blue, fontWeight: '900' },
  sellerMiniName: { color: C.ink, fontSize: 10, fontWeight: '900' },
  sellerMiniMeta: { color: C.muted, fontSize: 8, marginTop: 3 },
  optionLabel: { color: C.ink, fontSize: 10, fontWeight: '900', marginTop: 15 },
  optionRail: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 },
  optionChip: { borderWidth: 1, borderColor: C.line, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 8 },
  optionChipActive: { borderColor: C.blue, backgroundColor: C.pale },
  optionText: { color: C.muted, fontSize: 9, fontWeight: '700' },
  optionTextActive: { color: C.blue, fontWeight: '900' },
  stockRow: { flexDirection: 'row', alignItems: 'center', marginTop: 15 },
  stockDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.green, marginRight: 7 },
  stockText: { color: C.green, fontSize: 9, fontWeight: '800' },
  modalActions: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10 },
  modalHeart: { width: 45, height: 44, borderRadius: 12, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', marginTop: 17 },
  modalHeartText: { color: C.muted, fontSize: 22 },
  contactSeller: { alignItems: 'center', padding: 13 },
  contactSellerText: { color: C.blue, fontSize: 10, fontWeight: '900' },
  noticeModal: { backgroundColor: C.white, borderRadius: 21, padding: 21, margin: 20 },
  noticeTitle: { color: C.ink, fontSize: 20, fontWeight: '900', marginTop: 8 },
  noticeBody: { color: C.muted, fontSize: 11, lineHeight: 19, marginTop: 9, marginBottom: 5 },
  compareHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  compareLine: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  compareEmoji: { fontSize: 27, marginRight: 10 },
  compareName: { color: C.ink, fontSize: 10, fontWeight: '900' },
  compareMeta: { color: C.muted, fontSize: 8, marginTop: 3 },
  comparePrice: { color: C.blue, fontSize: 10, fontWeight: '900' },
  compareFloating: { position: 'absolute', right: 16, bottom: 78, backgroundColor: C.dark, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 11, elevation: 5 },
  compareFloatingText: { color: C.white, fontSize: 10, fontWeight: '900' },
});
