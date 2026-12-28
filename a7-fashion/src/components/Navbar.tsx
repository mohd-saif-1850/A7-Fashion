  import { useCallback, useEffect, useState } from "react";
  import {
    ActivityIndicator,
    FlatList,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
  } from "react-native";
  import { Ionicons } from "@expo/vector-icons";
  import { useRouter } from "expo-router";
  import { SafeAreaView } from "react-native-safe-area-context";
  import { useAuth } from "../context/AuthContext";
  import api from "../services/api";

  interface SearchProduct {
    _id: string;
    name: string;
    slug?: string;
    brand?: string;
    price: number;
    originalPrice?: number;
    media?: {
      url?: string;
      secure_url?: string;
      secureUrl?: string;
      resourceType?: string;
    }[];
    images?: string[];
    category?: {
      name?: string;
    };
  }

  const shopLinks = [
    { name: "Home", path: "/", icon: "home-outline" },
    { name: "Shop All", path: "/shop", icon: "grid-outline" },
    { name: "Jackets", path: "/category/jackets", icon: "shirt-outline" },
    { name: "Sportswear", path: "/category/sportswear", icon: "fitness-outline" },
    { name: "New Arrivals", path: "/new-arrivals", icon: "sparkles-outline" },
  ];

  const accountLinks = [
    {
      name: "My Account",
      path: "/profile",
      icon: "person-outline",
      protected: true,
    },
    {
      name: "My Orders",
      path: "/orders",
      icon: "bag-check-outline",
      protected: true,
    },
    {
      name: "My Wallet",
      path: "/wallet",
      icon: "wallet-outline",
      protected: true,
    },
    {
      name: "Wishlist",
      path: "/wishlist",
      icon: "heart-outline",
      protected: true,
    },
    {
      name: "About Us",
      path: "/about",
      icon: "information-circle-outline",
      protected: false,
    },
    {
      name: "Contact Us",
      path: "/contact",
      icon: "call-outline",
      protected: false,
    },
    {
      name: "Refer & Earn",
      path: "/refer-and-earn",
      icon: "gift-outline",
      protected: true,
    },
  ];

  const getProductImage = (product: SearchProduct) => {
    const media = product.media?.find(
      (item) => item.resourceType !== "video"
    );

    return (
      media?.url ||
      media?.secure_url ||
      media?.secureUrl ||
      product.images?.[0] ||
      ""
    );
  };

  const formatPrice = (price: number) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  export default function Navbar() {
    const router = useRouter();

    const {
      user,
      isAuthenticated,
      isLoading,
      accessToken,
      logout,
    } = useAuth();

    const [menuVisible, setMenuVisible] = useState(false);
    const [searchVisible, setSearchVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [suggestions, setSuggestions] = useState<SearchProduct[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [cartCount, setCartCount] = useState(0);
    const [logoutLoading, setLogoutLoading] = useState(false);

    const navigate = (path: string) => {
      setMenuVisible(false);
      setSearchVisible(false);
      router.push(path as never);
    };

    const fetchCartCount = useCallback(async () => {
      if (!isAuthenticated || !accessToken) {
        setCartCount(0);
        return;
      }

      try {
        const response = await api.get("/cart/get-cart", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        const count =
          response.data?.data?.totalItems ??
          response.data?.totalItems;

        setCartCount(typeof count === "number" ? count : 0);
      } catch (error) {
        console.error("Unable to fetch cart:", error);
      }
    }, [isAuthenticated, accessToken]);

    useEffect(() => {
      fetchCartCount();
    }, [fetchCartCount]);

    useEffect(() => {
      const query = searchQuery.trim();

      if (query.length < 2) {
        setSuggestions([]);
        setSearchLoading(false);
        return;
      }

      const controller = new AbortController();

      const timeout = setTimeout(async () => {
        try {
          setSearchLoading(true);

          const response = await api.get(
            "/products/search-suggestions",
            {
              params: { q: query },
              signal: controller.signal,
            }
          );

          if (!controller.signal.aborted) {
            setSuggestions(
              response.data?.products ??
              response.data?.data?.products ??
              []
            );
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            setSuggestions([]);
            console.error("Search failed:", error);
          }
        } finally {
          if (!controller.signal.aborted) {
            setSearchLoading(false);
          }
        }
      }, 350);

      return () => {
        clearTimeout(timeout);
        controller.abort();
      };
    }, [searchQuery]);

    const handleLogout = async () => {
      if (logoutLoading) return;

      setLogoutLoading(true);

      try {
        await logout();
      } catch (error) {
        console.error("Server logout failed:", error);
      } finally {
        setMenuVisible(false);
        setSearchVisible(false);
        setCartCount(0);
        setLogoutLoading(false);
        router.replace("/" as never);
      }
    };

    const submitSearch = () => {
      const query = searchQuery.trim();

      if (query.length < 2) return;

      setSearchVisible(false);
      setSuggestions([]);

      router.push(
        `/search?q=${encodeURIComponent(query)}` as never
      );
    };

    const openProduct = (product: SearchProduct) => {
      setSearchVisible(false);
      setSearchQuery("");
      setSuggestions([]);

      router.push(
        `/product/${product.slug || product._id}` as never
      );
    };

    const renderAccountLink = (
      item: typeof accountLinks[number]
    ) => {
      if (item.protected && !isAuthenticated) return null;

      return (
        <Pressable
          key={item.name}
          style={styles.menuLink}
          onPress={() => navigate(item.path)}
        >
          <Ionicons
            name={item.icon as any}
            size={21}
            color="#555555"
          />

          <Text style={styles.menuLinkText}>
            {item.name}
          </Text>

          <Ionicons
            name="chevron-forward"
            size={17}
            color="#AAAAAA"
          />
        </Pressable>
      );
    };

    return (
      <>
        <SafeAreaView
          edges={["top"]}
          style={styles.container}
        >
          <View style={styles.header}>
            <Pressable
              style={styles.brand}
              onPress={() => {
                setMenuVisible(false);
                setSearchVisible(false);
                router.replace("/");
              }}
            >
              <Image
                source={require("../../assets/images/logo.png")}
                style={styles.logo}
                resizeMode="contain"
              />
            </Pressable>

            <View style={styles.headerActions}>
              <Pressable
                style={styles.iconButton}
                onPress={() => {
                  setSearchVisible(true);
                  setMenuVisible(false);
                }}
                hitSlop={8}
              >
                <Ionicons
                  name="search-outline"
                  size={23}
                  color="#171717"
                />
              </Pressable>

              <Pressable
                style={styles.iconButton}
                onPress={() => navigate("/cart")}
                hitSlop={8}
              >
                <Ionicons
                  name="cart-outline"
                  size={25}
                  color="#171717"
                />

                {cartCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {cartCount > 99 ? "99+" : cartCount}
                    </Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                style={styles.iconButton}
                onPress={() => {
                  setMenuVisible(true);
                  setSearchVisible(false);
                }}
                hitSlop={8}
              >
                <Ionicons
                  name="menu-outline"
                  size={29}
                  color="#171717"
                />
              </Pressable>
            </View>
          </View>

          <View style={styles.announcement}>
            <Text style={styles.announcementText}>
              ELEVATE YOUR EVERYDAY STYLE
            </Text>
          </View>
        </SafeAreaView>

        <Modal
          visible={menuVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setMenuVisible(false)}
        >
          <SafeAreaView
            style={styles.modalSafeArea}
            edges={["top", "bottom"]}
          >
            <View style={styles.modalContainer}>
              <Pressable
                style={styles.backdrop}
                onPress={() => setMenuVisible(false)}
              />

              <View style={styles.drawer}>
                <View style={styles.drawerHeader}>
                  <View>
                    <Image
                      source={require("../../assets/images/logo.png")}
                      style={styles.drawerLogo}
                      resizeMode="contain"
                    />

                    <Text style={styles.drawerSubtitle}>
                      ELEVATE YOUR EVERYDAY STYLE
                    </Text>
                  </View>

                  <Pressable
                    style={styles.closeButton}
                    onPress={() => setMenuVisible(false)}
                  >
                    <Ionicons
                      name="close"
                      size={24}
                      color="#171717"
                    />
                  </Pressable>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.drawerContent}
                >
                  <Text style={styles.sectionTitle}>
                    DISCOVER
                  </Text>

                  {shopLinks.map((item) => (
                    <Pressable
                      key={item.name}
                      style={styles.menuLink}
                      onPress={() => navigate(item.path)}
                    >
                      <Ionicons
                        name={item.icon as any}
                        size={21}
                        color="#555555"
                      />

                      <Text style={styles.menuLinkText}>
                        {item.name}
                      </Text>

                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color="#AAAAAA"
                      />
                    </Pressable>
                  ))}

                  <View style={styles.separator} />

                  <Text style={styles.sectionTitle}>
                    YOUR ACCOUNT
                  </Text>

                  {isLoading ? (
                    <ActivityIndicator
                      color="#171717"
                      style={{ margin: 20 }}
                    />
                  ) : isAuthenticated ? (
                    <View style={styles.userCard}>
                      <View style={styles.avatar}>
                        <Ionicons
                          name="person"
                          size={21}
                          color="#FFFFFF"
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={styles.userName}>
                          {user?.name || "Welcome back"}
                        </Text>

                        <Text style={styles.userEmail}>
                          {user?.email}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      style={styles.signInButton}
                      onPress={() => navigate("/login")}
                    >
                      <Text style={styles.signInText}>
                        Sign In / Create Account
                      </Text>

                      <Ionicons
                        name="arrow-forward"
                        size={18}
                        color="#FFFFFF"
                      />
                    </Pressable>
                  )}

                  {accountLinks.map(renderAccountLink)}

                  {isAuthenticated && user?.role === "admin" && (
                    <Pressable
                      style={styles.adminButton}
                      onPress={() => navigate("/admin")}
                    >
                      <Ionicons
                        name="grid-outline"
                        size={20}
                        color="#FFFFFF"
                      />

                      <Text style={styles.adminText}>
                        Admin Dashboard
                      </Text>

                      <Ionicons
                        name="arrow-forward"
                        size={16}
                        color="#FFFFFF"
                        style={{ marginLeft: "auto" }}
                      />
                    </Pressable>
                  )}

                  {isAuthenticated && (
                    <Pressable
                      style={styles.logoutButton}
                      disabled={logoutLoading}
                      onPress={handleLogout}
                    >
                      {logoutLoading ? (
                        <ActivityIndicator color="#DC2626" />
                      ) : (
                        <>
                          <Ionicons
                            name="log-out-outline"
                            size={20}
                            color="#DC2626"
                          />

                          <Text style={styles.logoutText}>
                            Logout
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </ScrollView>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        <Modal
          visible={searchVisible}
          animationType="slide"
          onRequestClose={() => setSearchVisible(false)}
        >
          <SafeAreaView
            style={styles.searchScreen}
            edges={["top", "bottom"]}
          >
            <View style={styles.searchHeader}>
              <Pressable
                onPress={() => setSearchVisible(false)}
                hitSlop={10}
              >
                <Ionicons
                  name="arrow-back"
                  size={25}
                  color="#171717"
                />
              </Pressable>

              <Text style={styles.searchHeading}>
                SEARCH PRODUCTS
              </Text>

              <View style={{ width: 25 }} />
            </View>

            <View style={styles.searchInputContainer}>
              <Ionicons
                name="search-outline"
                size={20}
                color="#999999"
              />

              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search products..."
                placeholderTextColor="#999999"
                style={styles.searchInput}
                autoFocus
                returnKeyType="search"
                onSubmitEditing={submitSearch}
              />

              {searchLoading && (
                <ActivityIndicator color="#171717" />
              )}

              {searchQuery.length > 0 && (
                <Pressable
                  onPress={() => {
                    setSearchQuery("");
                    setSuggestions([]);
                  }}
                >
                  <Ionicons
                    name="close-circle"
                    size={20}
                    color="#999999"
                  />
                </Pressable>
              )}
            </View>

            {searchQuery.trim().length >= 2 && (
              <View style={styles.suggestionsHeader}>
                <Text style={styles.sectionTitle}>
                  SUGGESTIONS
                </Text>

                <Pressable onPress={submitSearch}>
                  <Text style={styles.viewAll}>
                    VIEW ALL
                  </Text>
                </Pressable>
              </View>
            )}

            <FlatList
              data={suggestions}
              keyExtractor={(item) => item._id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const image = getProductImage(item);

                return (
                  <Pressable
                    style={styles.productSuggestion}
                    onPress={() => openProduct(item)}
                  >
                    {image ? (
                      <Image
                        source={{ uri: image }}
                        style={styles.productImage}
                      />
                    ) : (
                      <View style={styles.productPlaceholder}>
                        <Ionicons
                          name="image-outline"
                          size={22}
                          color="#999999"
                        />
                      </View>
                    )}

                    <View style={{ flex: 1 }}>
                      {item.brand && (
                        <Text style={styles.productBrand}>
                          {item.brand}
                        </Text>
                      )}

                      <Text
                        numberOfLines={1}
                        style={styles.productName}
                      >
                        {item.name}
                      </Text>

                      <Text style={styles.productPrice}>
                        {formatPrice(item.price)}
                      </Text>
                    </View>

                    <Ionicons
                      name="arrow-forward"
                      size={17}
                      color="#999999"
                    />
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                searchQuery.trim().length >= 2 && !searchLoading ? (
                  <Text style={styles.emptyText}>
                    No matching products found.
                  </Text>
                ) : undefined
              }
            />
          </SafeAreaView>
        </Modal>
      </>
    );
  }

  const styles = StyleSheet.create({
    container: {
      backgroundColor: "#FFFFFF",
      borderBottomWidth: 1,
      borderBottomColor: "#EEEEEE",
      zIndex: 10,
    },

    header: {
      height: 66,
      paddingHorizontal: 18,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    brand: {
      justifyContent: "center",
    },

    logo: {
      width: 115,
      height: 48,
    },

    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
    },

    iconButton: {
      width: 40,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },

    badge: {
      position: "absolute",
      top: 0,
      right: -1,
      minWidth: 17,
      height: 17,
      borderRadius: 10,
      backgroundColor: "#171717",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 4,
    },

    badgeText: {
      fontSize: 9,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    announcement: {
      height: 29,
      backgroundColor: "#F7F6F2",
      alignItems: "center",
      justifyContent: "center",
    },

    announcementText: {
      fontSize: 9,
      fontWeight: "700",
      letterSpacing: 2,
      color: "#555555",
    },

    modalSafeArea: {
      flex: 1,
      backgroundColor: "transparent",
    },

    modalContainer: {
      flex: 1,
      flexDirection: "row",
    },

    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.4)",
    },

    drawer: {
      width: "87%",
      maxWidth: 380,
      backgroundColor: "#FFFFFF",
      paddingHorizontal: 20,
      paddingTop: 22,
    },

    drawerHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingBottom: 22,
      borderBottomWidth: 1,
      borderBottomColor: "#EEEEEE",
      marginBottom: 23,
    },

    drawerLogo: {
      width: 125,
      height: 38,
    },

    drawerSubtitle: {
      marginTop: 5,
      fontSize: 8,
      letterSpacing: 1.5,
      color: "#999999",
    },

    closeButton: {
      width: 38,
      height: 38,
      borderRadius: 20,
      backgroundColor: "#F5F5F5",
      alignItems: "center",
      justifyContent: "center",
    },

    drawerContent: {
      paddingBottom: 35,
    },

    sectionTitle: {
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 2,
      color: "#999999",
      marginBottom: 12,
    },

    menuLink: {
      minHeight: 49,
      flexDirection: "row",
      alignItems: "center",
      gap: 13,
      paddingHorizontal: 9,
      borderRadius: 10,
    },

    menuLinkText: {
      flex: 1,
      fontSize: 14,
      fontWeight: "500",
      color: "#333333",
    },

    separator: {
      height: 1,
      backgroundColor: "#EEEEEE",
      marginVertical: 21,
    },

    userCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 13,
      borderRadius: 12,
      backgroundColor: "#F7F6F2",
      marginBottom: 12,
    },

    avatar: {
      width: 40,
      height: 40,
      borderRadius: 22,
      backgroundColor: "#171717",
      alignItems: "center",
      justifyContent: "center",
    },

    userName: {
      fontSize: 13,
      fontWeight: "700",
      color: "#171717",
    },

    userEmail: {
      fontSize: 11,
      color: "#888888",
      marginTop: 3,
    },

    signInButton: {
      height: 48,
      paddingHorizontal: 15,
      backgroundColor: "#171717",
      borderRadius: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },

    signInText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "600",
    },

    adminButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: "#171717",
      padding: 14,
      borderRadius: 10,
      marginTop: 15,
    },

    adminText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "600",
    },

    logoutButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      marginTop: 14,
      borderTopWidth: 1,
      borderTopColor: "#EEEEEE",
    },

    logoutText: {
      fontSize: 13,
      fontWeight: "600",
      color: "#DC2626",
    },

    searchScreen: {
      flex: 1,
      backgroundColor: "#FFFFFF",
      paddingHorizontal: 18,
    },

    searchHeader: {
      height: 55,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 15,
    },

    searchHeading: {
      fontSize: 13,
      fontWeight: "800",
      letterSpacing: 1.5,
      color: "#171717",
    },

    searchInputContainer: {
      height: 50,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      borderWidth: 1,
      borderColor: "#E5E5E5",
      borderRadius: 10,
      paddingHorizontal: 13,
      backgroundColor: "#FAFAFA",
    },

    searchInput: {
      flex: 1,
      fontSize: 14,
      color: "#171717",
    },

    suggestionsHeader: {
      marginTop: 25,
      flexDirection: "row",
      justifyContent: "space-between",
    },

    viewAll: {
      fontSize: 10,
      fontWeight: "800",
      color: "#171717",
      letterSpacing: 1,
    },

    productSuggestion: {
      flexDirection: "row",
      alignItems: "center",
      gap: 13,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: "#F1F1F1",
    },

    productImage: {
      width: 55,
      height: 68,
      borderRadius: 7,
      backgroundColor: "#F5F5F5",
    },

    productPlaceholder: {
      width: 55,
      height: 68,
      borderRadius: 7,
      backgroundColor: "#F5F5F5",
      alignItems: "center",
      justifyContent: "center",
    },

    productBrand: {
      fontSize: 9,
      fontWeight: "700",
      letterSpacing: 1,
      color: "#999999",
    },

    productName: {
      fontSize: 12,
      fontWeight: "600",
      color: "#171717",
      marginTop: 4,
    },

    productPrice: {
      fontSize: 12,
      fontWeight: "700",
      color: "#171717",
      marginTop: 5,
    },

    emptyText: {
      textAlign: "center",
      marginTop: 35,
      fontSize: 13,
      color: "#888888",
    },
  });