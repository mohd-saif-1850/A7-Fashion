import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import LoginModal from "../components/LoginModel";
import api from "../services/api";

interface CartImage {
  url: string;
  publicId?: string;
  resourceType?: string;
  format?: string;
}

interface CartItem {
  productId: string;
  name: string;
  slug: string;
  images: CartImage[];
  price: number;
  originalPrice: number;
  size: string;
  quantity: number;
  stock: number;
  itemTotal: number;
}

interface CartData {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
}

const emptyCart: CartData = {
  items: [],
  totalItems: 0,
  subtotal: 0,
};

const formatPrice = (price: number) =>
  `₹${Number(price || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const getItemKey = (item: CartItem) =>
  `${item.productId}:${item.size}`;

export default function CartScreen() {
  const router = useRouter();

  const {
    accessToken,
    isAuthenticated,
    isLoading: authLoading,
  } = useAuth();

  const [cart, setCart] = useState<CartData>(emptyCart);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);

  const authHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${accessToken}`,
    }),
    [accessToken]
  );

  const getCart = useCallback(
    async (showLoader = false) => {
      if (!accessToken || !isAuthenticated) {
        setCart(emptyCart);
        setLoading(false);
        return;
      }

      try {
        if (showLoader) {
          setLoading(true);
        }

        setError("");

        const response = await api.get("/cart/get-cart", {
          headers: authHeaders,
        });

        const data =
          response.data?.data?.cart ??
          response.data?.data;

        setCart({
          items: data?.items || [],
          totalItems: data?.totalItems || 0,
          subtotal: data?.subtotal || 0,
        });
      } catch (err: any) {
        if (err?.response?.status === 401) {
          setCart(emptyCart);
          setLoginOpen(true);
        } else {
          setError(
            err?.response?.data?.message ||
              "Unable to load your shopping bag."
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken, isAuthenticated, authHeaders]
  );

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !accessToken) {
      setCart(emptyCart);
      setLoading(false);
      setLoginOpen(true);
      return;
    }

    getCart(true);
  }, [authLoading, isAuthenticated, accessToken, getCart]);

  const onRefresh = () => {
    setRefreshing(true);
    getCart();
  };

  const updateQuantity = async (
    item: CartItem,
    quantity: number
  ) => {
    if (quantity < 1 || quantity > item.stock) return;

    const key = getItemKey(item);

    try {
      setUpdating(key);
      setError("");

      await api.patch(
        "/cart/update-cart",
        {
          productId: item.productId,
          size: item.size,
          quantity,
        },
        {
          headers: authHeaders,
        }
      );

      await getCart();
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setLoginOpen(true);
      } else {
        setError(
          err?.response?.data?.message ||
            "Unable to update quantity."
        );
      }
    } finally {
      setUpdating(null);
    }
  };

  const removeItem = async (item: CartItem) => {
    const key = getItemKey(item);

    try {
      setRemoving(key);
      setError("");

      await api.patch(
        "/cart/remove-from-cart",
        {
          productId: item.productId,
          size: item.size,
        },
        {
          headers: authHeaders,
        }
      );

      await getCart();
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setLoginOpen(true);
      } else {
        setError(
          err?.response?.data?.message ||
            "Unable to remove this item."
        );
      }
    } finally {
      setRemoving(null);
    }
  };

  const confirmClearCart = () => {
    Alert.alert(
      "Clear shopping bag?",
      "All items will be removed from your cart.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Clear bag",
          style: "destructive",
          onPress: clearCart,
        },
      ]
    );
  };

  const clearCart = async () => {
    try {
      setClearing(true);
      setError("");

      await api.delete("/cart/clear-cart", {
        headers: authHeaders,
      });

      setCart(emptyCart);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setLoginOpen(true);
      } else {
        setError(
          err?.response?.data?.message ||
            "Unable to clear your shopping bag."
        );
      }
    } finally {
      setClearing(false);
    }
  };

  const totalSavings = useMemo(
    () =>
      cart.items.reduce(
        (total, item) =>
          total +
          Math.max(0, item.originalPrice - item.price) *
            item.quantity,
        0
      ),
    [cart.items]
  );

  const handleLoginSuccess = async () => {
    setLoginOpen(false);
    await getCart(true);
  };

  const openProduct = (slug: string, productId: string) => {
    router.push(`/product/${slug || productId}` as never);
  };

  const renderCartItem = ({ item }: { item: CartItem }) => {
    const key = getItemKey(item);
    const isUpdating = updating === key;
    const isRemoving = removing === key;
    const image = item.images?.[0]?.url;

    return (
      <View style={styles.productCard}>
        <Pressable
          style={styles.productImageContainer}
          onPress={() => openProduct(item.slug, item.productId)}
        >
          {image ? (
            <Image
              source={{ uri: image }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name="image-outline"
                size={30}
                color="#AAAAAA"
              />
            </View>
          )}
        </Pressable>

        <View style={styles.productDetails}>
          <View>
            <View style={styles.productHeading}>
              <Pressable
                style={styles.productNameContainer}
                onPress={() =>
                  openProduct(item.slug, item.productId)
                }
              >
                <Text
                  style={styles.productName}
                  numberOfLines={2}
                >
                  {item.name}
                </Text>
                <Text style={styles.brandText}>A7 FASHION</Text>
              </Pressable>

              <Pressable
                style={styles.removeButton}
                disabled={isRemoving || isUpdating}
                onPress={() => removeItem(item)}
              >
                {isRemoving ? (
                  <ActivityIndicator
                    size="small"
                    color="#DC2626"
                  />
                ) : (
                  <Ionicons
                    name="trash-outline"
                    size={19}
                    color="#888888"
                  />
                )}
              </Pressable>
            </View>

            <View style={styles.productMeta}>
              <View style={styles.metaBadge}>
                <Text style={styles.metaText}>
                  Size: {item.size}
                </Text>
              </View>

              <View style={styles.metaBadge}>
                <Text style={styles.metaText}>
                  {item.stock > 0
                    ? `${item.stock} in stock`
                    : "Out of stock"}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.productBottom}>
            <View style={styles.quantityContainer}>
              <Pressable
                style={styles.quantityButton}
                disabled={
                  item.quantity <= 1 ||
                  isUpdating ||
                  isRemoving
                }
                onPress={() =>
                  updateQuantity(item, item.quantity - 1)
                }
              >
                <Ionicons
                  name="remove"
                  size={16}
                  color={
                    item.quantity <= 1 ? "#CCCCCC" : "#171717"
                  }
                />
              </Pressable>

              <View style={styles.quantityValue}>
                {isUpdating ? (
                  <ActivityIndicator
                    size="small"
                    color="#171717"
                  />
                ) : (
                  <Text style={styles.quantityText}>
                    {item.quantity}
                  </Text>
                )}
              </View>

              <Pressable
                style={styles.quantityButton}
                disabled={
                  item.quantity >= item.stock ||
                  isUpdating ||
                  isRemoving
                }
                onPress={() =>
                  updateQuantity(item, item.quantity + 1)
                }
              >
                <Ionicons
                  name="add"
                  size={16}
                  color={
                    item.quantity >= item.stock
                      ? "#CCCCCC"
                      : "#171717"
                  }
                />
              </Pressable>
            </View>

            <View style={styles.priceContainer}>
              <Text style={styles.itemPrice}>
                {formatPrice(item.itemTotal)}
              </Text>

              {item.originalPrice > item.price && (
                <Text style={styles.originalPrice}>
                  {formatPrice(
                    item.originalPrice * item.quantity
                  )}
                </Text>
              )}
            </View>
          </View>
        </View>

        {isRemoving && (
          <View style={styles.removingOverlay}>
            <ActivityIndicator color="#171717" />
            <Text style={styles.removingText}>
              Removing item...
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (authLoading || loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#171717" />
        <Text style={styles.loadingText}>
          Preparing your shopping bag...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#171717"
          />
        }
      >
        <View style={styles.pageHeader}>
          <Text style={styles.eyebrow}>
            A7 FASHION / YOUR SELECTION
          </Text>

          <Text style={styles.pageTitle}>
            Your bag<Text style={styles.titleDot}>.</Text>
          </Text>

          <Text style={styles.itemCount}>
            {cart.totalItems}{" "}
            {cart.totalItems === 1 ? "item" : "items"} in your
            shopping bag
          </Text>

          <Pressable
            style={styles.continueButton}
            onPress={() => router.push("/shop" as never)}
          >
            <Ionicons
              name="arrow-back"
              size={16}
              color="#171717"
            />
            <Text style={styles.continueText}>
              Continue shopping
            </Text>
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => setError("")}>
              <Ionicons
                name="close"
                size={19}
                color="#B42318"
              />
            </Pressable>
          </View>
        ) : null}

        {cart.items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="bag-outline"
                size={35}
                color="#555555"
              />
            </View>

            <Text style={styles.emptyEyebrow}>
              NOTHING HERE YET
            </Text>

            <Text style={styles.emptyTitle}>
              Your bag is empty.
            </Text>

            <Text style={styles.emptyDescription}>
              Looks like you haven't found your next favourite
              piece yet. Explore our latest collection.
            </Text>

            <Pressable
              style={styles.exploreButton}
              onPress={() => router.push("/shop" as never)}
            >
              <Text style={styles.exploreButtonText}>
                EXPLORE COLLECTION
              </Text>
              <Ionicons
                name="arrow-forward"
                size={17}
                color="#FFFFFF"
              />
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.bagSectionHeader}>
              <Text style={styles.sectionEyebrow}>
                SHOPPING BAG ({cart.totalItems})
              </Text>

              <Pressable
                style={styles.clearButton}
                disabled={clearing}
                onPress={confirmClearCart}
              >
                {clearing ? (
                  <ActivityIndicator
                    size="small"
                    color="#DC2626"
                  />
                ) : (
                  <>
                    <Ionicons
                      name="trash-outline"
                      size={14}
                      color="#888888"
                    />
                    <Text style={styles.clearText}>
                      CLEAR BAG
                    </Text>
                  </>
                )}
              </Pressable>
            </View>

            <FlatList
              data={cart.items}
              renderItem={renderCartItem}
              keyExtractor={getItemKey}
              scrollEnabled={false}
              ItemSeparatorComponent={() => (
                <View style={styles.separator} />
              )}
            />

            <View style={styles.savedInfo}>
              <Ionicons
                name="refresh-outline"
                size={16}
                color="#999999"
              />
              <Text style={styles.savedInfoText}>
                Your cart is saved to your account.
              </Text>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryEyebrow}>
                ORDER SUMMARY
              </Text>

              <Text style={styles.summaryTitle}>
                Almost yours.
              </Text>

              <View style={styles.summaryRows}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Subtotal
                  </Text>
                  <Text style={styles.summaryValue}>
                    {formatPrice(cart.subtotal)}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Shipping
                  </Text>
                  <Text style={styles.shippingText}>
                    Calculated at checkout
                  </Text>
                </View>

                {totalSavings > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                      Product savings
                    </Text>
                    <Text style={styles.savingsText}>
                      -{formatPrice(totalSavings)}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  Subtotal
                </Text>
                <Text style={styles.totalValue}>
                  {formatPrice(cart.subtotal)}
                </Text>
              </View>

              <Pressable
                style={styles.checkoutButton}
                onPress={() =>
                  router.push("/checkout" as never)
                }
              >
                <Text style={styles.checkoutButtonText}>
                  PROCEED TO CHECKOUT
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={17}
                  color="#FFFFFF"
                />
              </Pressable>

              <Text style={styles.checkoutNote}>
                Shipping and applicable discounts will be
                calculated at checkout.
              </Text>

              <View style={styles.trustSection}>
                <View style={styles.trustRow}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={17}
                    color="#777777"
                  />
                  <Text style={styles.trustText}>
                    Secure checkout
                  </Text>
                </View>

                <View style={styles.trustRow}>
                  <Ionicons
                    name="car-outline"
                    size={17}
                    color="#777777"
                  />
                  <Text style={styles.trustText}>
                    Delivery details at checkout
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        <View style={styles.bottomBrand}>
          <Text style={styles.bottomBrandText}>
            A7 FASHION · DEFINE YOUR EVERYDAY STYLE
          </Text>
        </View>
      </ScrollView>

      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FAFAF8",
  },
  scrollContent: {
    paddingHorizontal: 19,
    paddingTop: 28,
    paddingBottom: 45,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: "#FAFAF8",
    alignItems: "center",
    justifyContent: "center",
    gap: 15,
  },
  loadingText: {
    fontSize: 11,
    color: "#888888",
    letterSpacing: 0.5,
  },
  pageHeader: {
    borderBottomWidth: 1,
    borderBottomColor: "#E9E8E4",
    paddingBottom: 25,
    marginBottom: 25,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#999999",
    marginBottom: 13,
  },
  pageTitle: {
    fontSize: 39,
    fontWeight: "700",
    letterSpacing: -2,
    color: "#171714",
  },
  titleDot: {
    color: "#C8C6C0",
  },
  itemCount: {
    fontSize: 12,
    color: "#888888",
    marginTop: 8,
  },
  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 22,
    alignSelf: "flex-start",
  },
  continueText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#171717",
  },
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    padding: 13,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: "#B42318",
  },
  emptyContainer: {
    minHeight: 390,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 15,
  },
  emptyIcon: {
    width: 82,
    height: 82,
    borderRadius: 45,
    backgroundColor: "#F0F0EC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 26,
  },
  emptyEyebrow: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#999999",
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 27,
    fontWeight: "600",
    letterSpacing: -1,
    color: "#171714",
  },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 21,
    color: "#888888",
    textAlign: "center",
    marginTop: 12,
    maxWidth: 290,
  },
  exploreButton: {
    height: 49,
    backgroundColor: "#171714",
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 13,
    marginTop: 27,
  },
  exploreButtonText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  bagSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 17,
  },
  sectionEyebrow: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#888888",
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 5,
  },
  clearText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#888888",
    letterSpacing: 0.5,
  },
  productCard: {
    flexDirection: "row",
    gap: 13,
    paddingVertical: 20,
    position: "relative",
    minHeight: 160,
  },
  productImageContainer: {
    width: 112,
    height: 148,
    backgroundColor: "#EFEEE9",
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  productDetails: {
    flex: 1,
    justifyContent: "space-between",
    minWidth: 0,
  },
  productHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 5,
  },
  productNameContainer: {
    flex: 1,
  },
  productName: {
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
    color: "#171717",
  },
  brandText: {
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: "#AAAAAA",
    marginTop: 7,
  },
  removeButton: {
    width: 28,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  productMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 12,
  },
  metaBadge: {
    borderWidth: 1,
    borderColor: "#E8E7E2",
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  metaText: {
    fontSize: 9,
    color: "#777777",
  },
  productBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 5,
    marginTop: 13,
  },
  quantityContainer: {
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E4DF",
  },
  quantityButton: {
    width: 29,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityValue: {
    width: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#171717",
  },
  priceContainer: {
    alignItems: "flex-end",
  },
  itemPrice: {
    fontSize: 12,
    fontWeight: "800",
    color: "#171717",
  },
  originalPrice: {
    fontSize: 9,
    color: "#AAAAAA",
    textDecorationLine: "line-through",
    marginTop: 4,
  },
  separator: {
    height: 1,
    backgroundColor: "#E9E8E4",
  },
  removingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    zIndex: 2,
  },
  removingText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#171717",
  },
  savedInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 20,
    marginBottom: 30,
  },
  savedInfoText: {
    fontSize: 10,
    color: "#999999",
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E9E8E4",
    padding: 21,
  },
  summaryEyebrow: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
    color: "#999999",
  },
  summaryTitle: {
    fontSize: 21,
    fontWeight: "700",
    letterSpacing: -0.7,
    color: "#171714",
    marginTop: 9,
  },
  summaryRows: {
    borderBottomWidth: 1,
    borderBottomColor: "#E9E8E4",
    paddingVertical: 22,
    marginTop: 5,
    gap: 18,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  summaryLabel: {
    fontSize: 11,
    color: "#777777",
  },
  summaryValue: {
    fontSize: 11,
    fontWeight: "700",
    color: "#171717",
  },
  shippingText: {
    fontSize: 9,
    color: "#999999",
    textAlign: "right",
  },
  savingsText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#247A45",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 23,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#171717",
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#171717",
  },
  checkoutButton: {
    height: 52,
    backgroundColor: "#171714",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  checkoutButtonText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
    color: "#FFFFFF",
  },
  checkoutNote: {
    fontSize: 9,
    lineHeight: 17,
    textAlign: "center",
    color: "#999999",
    marginTop: 13,
  },
  trustSection: {
    borderTopWidth: 1,
    borderTopColor: "#E9E8E4",
    marginTop: 24,
    paddingTop: 20,
    gap: 16,
  },
  trustRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  trustText: {
    fontSize: 10,
    color: "#777777",
  },
  bottomBrand: {
    alignItems: "center",
    marginTop: 35,
  },
  bottomBrandText: {
    fontSize: 8,
    letterSpacing: 1.5,
    color: "#AAAAAA",
  },
});