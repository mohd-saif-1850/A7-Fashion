import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import api from "../services/api";

interface ICategory {
  _id: string;
  name: string;
  slug: string;
  sizes?: string[];
  isActive: boolean;
}

interface IProductMedia {
  url?: string;
  secure_url?: string;
  secureUrl?: string;
  resourceType?: "image" | "video";
}

interface IProduct {
  _id: string;
  name: string;
  slug: string;
  brand?: string;
  color?: string;
  price: number;
  originalPrice?: number;
  description?: string;
  category: ICategory | string;
  media?: IProductMedia[];
  images?: string[];
  isActive: boolean;
  isFeatured?: boolean;
  priority?: number;
  createdAt?: string;
}

interface ProductResponse {
  success: boolean;
  products: IProduct[];
  message?: string;
}

interface CategoryResponse {
  success: boolean;
  categories: ICategory[];
  message?: string;
}

const colors = {
  ink: "#20201E",
  muted: "#77756F",
  paper: "#F4F2ED",
  sand: "#E9E6DF",
  line: "#EAE8E3",
  gold: "#C9C2B5",
  white: "#FFFFFF",
  dark: "#22221F",
  productBackground: "#F5F4F1",
  ctaBackground: "#F1EFEA"
};

const philosophyImages = [
  "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85"
];

const getImage = (product?: IProduct) => {
  const media = product?.media?.find(
    item =>
      item.resourceType !== "video" &&
      (item.url || item.secure_url || item.secureUrl)
  );

  return (
    media?.url ||
    media?.secure_url ||
    media?.secureUrl ||
    product?.images?.[0] ||
    ""
  );
};

const getCategoryName = (category: IProduct["category"]) => {
  if (typeof category === "object" && category !== null) {
    return category.name || "Collection";
  }

  return "Collection";
};

const getCategorySlug = (category: IProduct["category"]) => {
  if (typeof category === "object" && category !== null) {
    return category.slug || "";
  }

  return "";
};

const getCategoryId = (category: IProduct["category"]) => {
  if (typeof category === "object" && category !== null) {
    return category._id;
  }

  return category;
};

const formatPrice = (price: number) =>
  `₹${Number(price || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0
  })}`;

const getDiscount = (product: IProduct) => {
  if (!product.originalPrice || product.originalPrice <= product.price) {
    return 0;
  }

  return Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );
};

const ArrowIcon = ({ color = colors.white, size = 18 }: {
  color?: string;
  size?: number;
}) => (
  <Ionicons name="arrow-up-right-box" size={size} color={color} />
);

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [products, setProducts] = useState<IProduct[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSlide, setActiveSlide] = useState(0);
  const logoScale = useRef(new Animated.Value(0.88)).current;
  const logoOpacity = useRef(new Animated.Value(0.35)).current;
  const loadingLine = useRef(new Animated.Value(0)).current;

  const horizontalPadding = width >= 700 ? 48 : 24;
  const heroImageHeight = Math.min(Math.max(width * 0.88, 310), 470);
  const productCardWidth = width >= 700 ? "31.5%" : "48%";

  useEffect(() => {
    const logoAnimation = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(logoScale, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true
          }),
          Animated.timing(logoOpacity, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true
          })
        ]),
        Animated.parallel([
          Animated.timing(logoScale, {
            toValue: 0.88,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true
          }),
          Animated.timing(logoOpacity, {
            toValue: 0.45,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true
          })
        ])
      ])
    );

    const progressAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(loadingLine, {
          toValue: 1,
          duration: 1250,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false
        }),
        Animated.timing(loadingLine, {
          toValue: 0,
          duration: 0,
          useNativeDriver: false
        })
      ])
    );

    logoAnimation.start();
    progressAnimation.start();

    return () => {
      logoAnimation.stop();
      progressAnimation.stop();
    };
  }, [loadingLine, logoOpacity, logoScale]);

  const fetchHomeData = useCallback(async () => {
    const loadingStartedAt = Date.now();

    try {
      setLoading(true);
      setError("");

      const [productResponse, categoryResponse] = await Promise.all([
        api.get<ProductResponse>("/products/get-all-product?page=1&limit=100"),
        api.get<CategoryResponse>("/categories/get-all-category")
      ]);

      if (!productResponse.data?.success) {
        throw new Error(
          productResponse.data?.message || "Unable to load products."
        );
      }

      setProducts(
        (productResponse.data.products || []).filter(
          product => product.isActive !== false
        )
      );

      setCategories(
        (categoryResponse.data?.categories || []).filter(
          category => category.isActive !== false
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the homepage."
      );
    } finally {
      const elapsed = Date.now() - loadingStartedAt;
      const remaining = Math.max(0, 1600 - elapsed);

      if (remaining > 0) {
        await new Promise(resolve => setTimeout(resolve, remaining));
      }

      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHomeData();
  }, [fetchHomeData]);

  const carouselProducts = useMemo(() => {
    const sorted = [...products].sort((a, b) => {
      const priorityDifference = (b.priority || 0) - (a.priority || 0);

      if (priorityDifference !== 0) {
        return priorityDifference;
      }

      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    });

    const featured = sorted.filter(product => product.isFeatured);

    return (featured.length ? featured : sorted)
      .filter(product => getImage(product))
      .slice(0, 8);
  }, [products]);

  const featuredProducts = useMemo(() => {
    const sorted = [...products].sort(
      (a, b) => (b.priority || 0) - (a.priority || 0)
    );

    const featured = sorted.filter(product => product.isFeatured);

    return (featured.length ? featured : sorted).slice(0, 4);
  }, [products]);

  const collections = useMemo(() => {
    return categories.slice(0, 3).map(category => {
      const categoryProducts = products.filter(
        product =>
          getCategorySlug(product.category) === category.slug ||
          getCategoryId(product.category) === category._id
      );

      const image = categoryProducts
        .map(product => getImage(product))
        .find(Boolean);

      return {
        ...category,
        image: image || "",
        productCount: categoryProducts.length
      };
    });
  }, [categories, products]);

  useEffect(() => {
    setActiveSlide(0);
  }, [carouselProducts.length]);

  useEffect(() => {
    if (carouselProducts.length < 2) {
      return;
    }

    const interval = setInterval(() => {
      setActiveSlide(current => (current + 1) % carouselProducts.length);
    }, 5500);

    return () => clearInterval(interval);
  }, [carouselProducts.length]);

  const nextSlide = () => {
    if (carouselProducts.length < 2) {
      return;
    }

    setActiveSlide(current => (current + 1) % carouselProducts.length);
  };

  const previousSlide = () => {
    if (carouselProducts.length < 2) {
      return;
    }

    setActiveSlide(
      current =>
        (current - 1 + carouselProducts.length) % carouselProducts.length
    );
  };

  const openProduct = (product: IProduct) => {
    router.push(`/product/${product.slug || product._id}` as never);
  };

  const openShop = () => {
    router.push("/shop" as never);
  };

  const currentProduct = carouselProducts[activeSlide];
  const currentImage = getImage(currentProduct);

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.heroSection}>
        <View style={styles.heroCard}>
          {loading ? (
            <View
              style={[
                styles.heroLoading,
                { minHeight: heroImageHeight + 300 }
              ]}
            >
              <View style={styles.heroSkeletonImage} />
              <View style={styles.heroSkeletonCopy}>
                <View style={styles.skeletonEyebrow} />
                <View style={styles.skeletonTitle} />
                <View style={styles.skeletonDescription} />
                <View style={styles.skeletonButton} />
              </View>
            </View>
          ) : currentProduct ? (
            <>
              <View
                style={[
                  styles.heroImageWrap,
                  { height: heroImageHeight }
                ]}
              >
                {currentImage ? (
                  <Image
                    key={currentProduct._id}
                    source={{ uri: currentImage }}
                    style={styles.heroImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.heroImageFallback}>
                    <Text style={styles.heroFallbackText}>A7 FASHION</Text>
                  </View>
                )}

                <View style={styles.imageTag}>
                  <Text style={styles.imageTagText}>
                    {currentProduct.isFeatured
                      ? "A7 FEATURED"
                      : "A7 COLLECTION"}
                  </Text>
                </View>

                <View style={styles.selectedProductTag}>
                  <Text style={styles.selectedProductEyebrow}>
                    SELECTED FOR YOU
                  </Text>
                  <Text
                    style={styles.selectedProductName}
                    numberOfLines={2}
                  >
                    {currentProduct.name}
                  </Text>
                </View>
              </View>

              <View style={styles.heroCopy}>
                <View style={styles.eyebrowRow}>
                  <View style={styles.eyebrowLine} />
                  <Text style={styles.eyebrow}>
                    A7 FASHION · THE SELECTION
                  </Text>
                </View>

                <Text style={styles.heroCategory}>
                  {getCategoryName(currentProduct.category).toUpperCase()}
                </Text>

                <Text style={styles.heroTitle} numberOfLines={3}>
                  {currentProduct.name}
                </Text>

                <Text style={styles.heroDescription} numberOfLines={3}>
                  {currentProduct.description ||
                    "Discover the details, quality and character of this A7 FASHION essential."}
                </Text>

                <View style={styles.priceRow}>
                  <Text style={styles.heroPrice}>
                    {formatPrice(currentProduct.price)}
                  </Text>

                  {!!currentProduct.originalPrice &&
                    currentProduct.originalPrice > currentProduct.price && (
                      <>
                        <Text style={styles.oldPrice}>
                          {formatPrice(currentProduct.originalPrice)}
                        </Text>
                        <Text style={styles.discountPill}>
                          {getDiscount(currentProduct)}% OFF
                        </Text>
                      </>
                    )}
                </View>

                <Pressable
                  style={styles.primaryButton}
                  onPress={() => openProduct(currentProduct)}
                >
                  <Text style={styles.primaryButtonText}>
                    DISCOVER THIS PIECE
                  </Text>
                  <ArrowIcon />
                </Pressable>

                <View style={styles.carouselControls}>
                  <Pressable
                    onPress={previousSlide}
                    disabled={carouselProducts.length < 2}
                    style={[
                      styles.carouselArrow,
                      carouselProducts.length < 2 && styles.disabledControl
                    ]}
                  >
                    <Ionicons
                      name="arrow-back"
                      size={17}
                      color={colors.ink}
                    />
                  </Pressable>

                  <Pressable
                    onPress={nextSlide}
                    disabled={carouselProducts.length < 2}
                    style={[
                      styles.carouselArrow,
                      carouselProducts.length < 2 && styles.disabledControl
                    ]}
                  >
                    <Ionicons
                      name="arrow-forward"
                      size={17}
                      color={colors.ink}
                    />
                  </Pressable>

                  <View style={styles.dots}>
                    {carouselProducts.map((product, index) => (
                      <Pressable
                        key={product._id}
                        onPress={() => setActiveSlide(index)}
                        style={[
                          styles.dot,
                          activeSlide === index && styles.activeDot
                        ]}
                      />
                    ))}
                  </View>

                  <Text style={styles.slideCount}>
                    {String(activeSlide + 1).padStart(2, "0")} /{" "}
                    {String(carouselProducts.length).padStart(2, "0")}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.emptyHero}>
              <Text style={styles.eyebrow}>A7 FASHION</Text>
              <Text style={styles.emptyHeroTitle}>
                Discover your style.
              </Text>
              <Pressable
                style={styles.primaryButton}
                onPress={openShop}
              >
                <Text style={styles.primaryButtonText}>
                  EXPLORE COLLECTION
                </Text>
                <ArrowIcon />
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.heroFootnote}>
          <Text style={styles.heroFootnoteText}>
            CONTEMPORARY MENSWEAR
          </Text>
          <Text style={styles.heroFootnoteText}>
            DESIGNED TO DEFINE YOUR STYLE
          </Text>
        </View>
      </View>

      <View style={styles.promiseStrip}>
        {[
          "DESIGNED FOR EVERYDAY",
          "QUALITY IN EVERY DETAIL",
          "CONFIDENCE IN EVERY FIT"
        ].map(item => (
          <View key={item} style={styles.promiseItem}>
            <View style={styles.promiseDot} />
            <Text style={styles.promiseText}>{item}</Text>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.section,
          { paddingHorizontal: horizontalPadding }
        ]}
      >
        <View style={styles.sectionHeading}>
          <Text style={styles.eyebrow}>DISCOVER A7</Text>
          <Text style={styles.sectionTitle}>
            Explore collections.
          </Text>
          <Text style={styles.sectionSubtitle}>
            Find the pieces that define your everyday style.
          </Text>
        </View>

        <View style={styles.collectionHeaderLink}>
          <Pressable onPress={openShop} style={styles.smallTextLink}>
            <Text style={styles.smallTextLinkLabel}>VIEW ALL</Text>
            <Ionicons
              name="arrow-forward"
              size={15}
              color={colors.ink}
            />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.collectionLoading}>
            <ActivityIndicator color={colors.ink} />
          </View>
        ) : collections.length ? (
          <View style={styles.collectionList}>
            {collections.map((collection, index) => (
              <Pressable
                key={collection._id}
                style={styles.collectionCard}
                onPress={() =>
                  router.push(`/category/${collection.slug}` as never)
                }
              >
                {collection.image ? (
                  <Image
                    source={{ uri: collection.image }}
                    style={styles.collectionImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.collectionImageFallback} />
                )}

                <View style={styles.collectionShade} />

                <View style={styles.collectionInfo}>
                  <View style={styles.collectionText}>
                    <Text style={styles.collectionNumber}>
                      COLLECTION 0{index + 1}
                    </Text>
                    <Text style={styles.collectionName}>
                      {collection.name}
                    </Text>
                    <Text style={styles.collectionCount}>
                      {collection.productCount}{" "}
                      {collection.productCount === 1
                        ? "piece"
                        : "pieces"}{" "}
                      to explore
                    </Text>
                  </View>

                  <View style={styles.collectionArrow}>
                    <ArrowIcon size={21} />
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              Collections will appear here once they're added.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.productsSection}>
        <View
          style={[
            styles.section,
            { paddingHorizontal: horizontalPadding }
          ]}
        >
          <View style={styles.sectionHeading}>
            <Text style={styles.eyebrow}>THE A7 EDIT</Text>
            <Text style={styles.sectionTitle}>Pieces to own.</Text>
            <Text style={styles.sectionSubtitle}>
              The essentials worth adding to your rotation.
            </Text>
          </View>

          <View style={styles.productHeaderLink}>
            <Pressable onPress={openShop} style={styles.smallTextLink}>
              <Text style={styles.smallTextLinkLabel}>SHOP ALL</Text>
              <Ionicons
                name="arrow-forward"
                size={15}
                color={colors.ink}
              />
            </Pressable>
          </View>

          {error ? (
            <View style={styles.errorState}>
              <Ionicons
                name="cloud-offline-outline"
                size={28}
                color="#A33A32"
              />
              <Text style={styles.errorText}>{error}</Text>
              <Text style={styles.errorHint}>
                Please check your backend connection.
              </Text>
              <Pressable
                style={styles.retryButton}
                onPress={fetchHomeData}
              >
                <Text style={styles.retryText}>TRY AGAIN</Text>
              </Pressable>
            </View>
          ) : loading ? (
            <View style={styles.productGrid}>
              {[1, 2, 3, 4].map(item => (
                <View
                  key={item}
                  style={[
                    styles.productCard,
                    { width: productCardWidth }
                  ]}
                >
                  <View style={styles.productSkeletonImage} />
                  <View style={styles.skeletonLine} />
                  <View
                    style={[
                      styles.skeletonLine,
                      styles.skeletonLineShort
                    ]}
                  />
                </View>
              ))}
            </View>
          ) : featuredProducts.length ? (
            <View style={styles.productGrid}>
              {featuredProducts.map(item => {
                const image = getImage(item);
                const discount = getDiscount(item);

                return (
                  <Pressable
                    key={item._id}
                    style={[
                      styles.productCard,
                      { width: productCardWidth }
                    ]}
                    onPress={() => openProduct(item)}
                  >
                    <View style={styles.productImageWrap}>
                      {image ? (
                        <Image
                          source={{ uri: image }}
                          style={styles.productImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.productImageFallback}>
                          <Text style={styles.fallbackLogo}>A7</Text>
                        </View>
                      )}

                      {item.isFeatured && (
                        <Text style={styles.featuredTag}>
                          FEATURED
                        </Text>
                      )}

                      {discount > 0 && (
                        <Text style={styles.productDiscount}>
                          -{discount}%
                        </Text>
                      )}

                      <View style={styles.productQuickArrow}>
                        <ArrowIcon color={colors.ink} size={18} />
                      </View>
                    </View>

                    <Text
                      style={styles.productCategory}
                      numberOfLines={1}
                    >
                      {getCategoryName(item.category).toUpperCase()}
                    </Text>

                    <Text
                      style={styles.productName}
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>

                    <View style={styles.productPriceRow}>
                      <Text style={styles.productPrice}>
                        {formatPrice(item.price)}
                      </Text>

                      {!!item.originalPrice &&
                        item.originalPrice > item.price && (
                          <Text style={styles.productOldPrice}>
                            {formatPrice(item.originalPrice)}
                          </Text>
                        )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                New pieces are coming soon.
              </Text>
            </View>
          )}

          <Pressable style={styles.textLink} onPress={openShop}>
            <Text style={styles.textLinkLabel}>
              EXPLORE ALL PRODUCTS
            </Text>
            <Ionicons
              name="arrow-forward"
              size={16}
              color={colors.ink}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.philosophySection}>
        <View
          style={[
            styles.philosophyContent,
            { paddingHorizontal: horizontalPadding }
          ]}
        >
          <Text style={styles.darkEyebrow}>
            THE A7 PHILOSOPHY
          </Text>

          <Text style={styles.philosophyTitle}>
            Less ordinary.{"\n"}
            <Text style={styles.philosophyItalic}>
              More you.
            </Text>
          </Text>

          <Text style={styles.philosophyDescription}>
            Style is not about following every trend. It is about knowing
            what works for you. A7 brings together contemporary menswear
            and everyday essentials for a more confident way of dressing.
          </Text>

          <Pressable
            style={styles.philosophyLink}
            onPress={openShop}
          >
            <Text style={styles.philosophyLinkText}>
              EXPLORE THE COLLECTION
            </Text>
            <ArrowIcon size={17} />
          </Pressable>
        </View>

        <View style={styles.philosophyImages}>
          <Image
            source={{ uri: philosophyImages[0] }}
            style={[
              styles.philosophyImage,
              styles.philosophyImageOne
            ]}
            resizeMode="cover"
          />

          <Image
            source={{ uri: philosophyImages[1] }}
            style={[
              styles.philosophyImage,
              styles.philosophyImageTwo
            ]}
            resizeMode="cover"
          />
        </View>
      </View>

      <View
        style={[
          styles.section,
          styles.differenceSection,
          { paddingHorizontal: horizontalPadding }
        ]}
      >
        <View style={styles.centerHeading}>
          <Text style={styles.eyebrow}>
            THE A7 DIFFERENCE
          </Text>
          <Text style={styles.sectionTitle}>
            Made with intention.
          </Text>
        </View>

        <View style={styles.differenceList}>
          {[
            {
              number: "01",
              title: "Thoughtful Design",
              description:
                "Modern silhouettes with attention to every detail."
            },
            {
              number: "02",
              title: "Everyday Comfort",
              description:
                "Styles made to move with you throughout the day."
            },
            {
              number: "03",
              title: "Timeless Appeal",
              description:
                "Versatile essentials that go beyond passing trends."
            }
          ].map(item => (
            <View
              key={item.number}
              style={styles.differenceItem}
            >
              <Text style={styles.differenceNumber}>
                {item.number}
              </Text>
              <Text style={styles.differenceTitle}>
                {item.title}
              </Text>
              <Text style={styles.differenceDescription}>
                {item.description}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.finalCta}>
        <Text style={styles.eyebrow}>
          YOUR STYLE STARTS HERE
        </Text>

        <Text style={styles.finalCtaTitle}>
          Find your next{"\n"}
          <Text style={styles.finalCtaItalic}>
            favourite.
          </Text>
        </Text>

        <Text style={styles.finalCtaDescription}>
          Explore the latest from A7 FASHION. Discover your fit,
          define your style and make it yours.
        </Text>

        <Pressable
          style={styles.finalCtaButton}
          onPress={openShop}
        >
          <Text style={styles.primaryButtonText}>
            SHOP THE COLLECTION
          </Text>
          <ArrowIcon />
        </Pressable>
      </View>
      </ScrollView>

      {loading && (
        <View style={styles.appLoadingOverlay}>
          <Animated.View
            style={[
              styles.loadingLogoWrap,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }]
              }
            ]}
          >
            <Image
              source={require("../../assets/images/logo.png")}
              style={styles.loadingLogo}
              resizeMode="contain"
            />
          </Animated.View>

          <Text style={styles.loadingBrand}>A7 FASHION</Text>
          <Text style={styles.loadingCaption}>A DIFFERENT WAY TO DRESS</Text>

          <View style={styles.loadingTrack}>
            <Animated.View
              style={[
                styles.loadingProgress,
                {
                  width: loadingLine.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["8%", "100%"]
                  })
                }
              ]}
            />
          </View>

          <Text style={styles.loadingStatus}>PREPARING YOUR EXPERIENCE</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white
  },
  scrollView: {
    flex: 1
  },
  appLoadingOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    elevation: 1000,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32
  },
  loadingLogoWrap: {
    width: 154,
    height: 154,
    alignItems: "center",
    justifyContent: "center"
  },
  loadingLogo: {
    width: "100%",
    height: "100%"
  },
  loadingBrand: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 5,
    marginTop: 24
  },
  loadingCaption: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 2.4,
    marginTop: 10
  },
  loadingTrack: {
    width: 138,
    height: 2,
    backgroundColor: "#D8D4CB",
    marginTop: 44,
    overflow: "hidden"
  },
  loadingProgress: {
    height: "100%",
    backgroundColor: colors.ink
  },
  loadingStatus: {
    color: "#918D84",
    fontSize: 7,
    fontWeight: "700",
    letterSpacing: 1.8,
    marginTop: 15
  },
  content: {
    paddingBottom: 0
  },
  heroSection: {
    backgroundColor: colors.paper,
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 16
  },
  heroCard: {
    backgroundColor: colors.sand,
    overflow: "hidden"
  },
  heroImageWrap: {
    width: "100%",
    backgroundColor: "#DDD9D0",
    position: "relative"
  },
  heroImage: {
    width: "100%",
    height: "100%"
  },
  heroImageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DDD9D0"
  },
  heroFallbackText: {
    color: "#89857D",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 4
  },
  imageTag: {
    position: "absolute",
    top: 16,
    left: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "rgba(255,255,255,0.92)"
  },
  imageTagText: {
    color: colors.ink,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.8
  },
  selectedProductTag: {
    position: "absolute",
    bottom: 16,
    right: 16,
    maxWidth: 210,
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 15,
    paddingVertical: 12,
    alignItems: "flex-end"
  },
  selectedProductEyebrow: {
    color: colors.muted,
    fontSize: 7,
    letterSpacing: 1.8
  },
  selectedProductName: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 7,
    textAlign: "right"
  },
  heroCopy: {
    paddingHorizontal: 23,
    paddingTop: 27,
    paddingBottom: 25
  },
  heroLoading: {
    backgroundColor: colors.sand
  },
  heroSkeletonImage: {
    height: 310,
    backgroundColor: "#DDD9D0"
  },
  heroSkeletonCopy: {
    padding: 24
  },
  skeletonEyebrow: {
    width: 120,
    height: 8,
    backgroundColor: "#D3CFC6"
  },
  skeletonTitle: {
    width: "80%",
    height: 35,
    backgroundColor: "#D3CFC6",
    marginTop: 25
  },
  skeletonDescription: {
    width: "90%",
    height: 12,
    backgroundColor: "#D3CFC6",
    marginTop: 20
  },
  skeletonButton: {
    width: 180,
    height: 50,
    backgroundColor: "#D3CFC6",
    marginTop: 30
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 25
  },
  eyebrowLine: {
    width: 28,
    height: 1,
    backgroundColor: "#8A857A"
  },
  eyebrow: {
    color: "#89867F",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2.1
  },
  heroCategory: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2
  },
  heroTitle: {
    color: colors.ink,
    fontSize: 37,
    lineHeight: 43,
    letterSpacing: -1.7,
    fontWeight: "500",
    marginTop: 12
  },
  heroDescription: {
    color: "#77756F",
    fontSize: 12,
    lineHeight: 22,
    marginTop: 14
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 20
  },
  heroPrice: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800"
  },
  oldPrice: {
    color: "#99958D",
    fontSize: 13,
    textDecorationLine: "line-through"
  },
  discountPill: {
    color: "#514D44",
    backgroundColor: "#D9D4C9",
    paddingHorizontal: 9,
    paddingVertical: 6,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1
  },
  primaryButton: {
    minHeight: 53,
    backgroundColor: colors.ink,
    paddingHorizontal: 21,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 22,
    alignSelf: "flex-start",
    marginTop: 27
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5
  },
  carouselControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 30
  },
  carouselArrow: {
    width: 38,
    height: 38,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#A9A59D",
    alignItems: "center",
    justifyContent: "center"
  },
  disabledControl: {
    opacity: 0.35
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: 7,
    flex: 1
  },
  dot: {
    width: 8,
    height: 4,
    backgroundColor: "#B8B4AC",
    borderRadius: 4
  },
  activeDot: {
    width: 26,
    backgroundColor: colors.ink
  },
  slideCount: {
    color: colors.muted,
    fontSize: 9,
    letterSpacing: 1.2
  },
  emptyHero: {
    minHeight: 420,
    padding: 28,
    alignItems: "center",
    justifyContent: "center"
  },
  emptyHeroTitle: {
    color: colors.ink,
    fontSize: 39,
    textAlign: "center",
    letterSpacing: -1.5,
    marginTop: 18
  },
  heroFootnote: {
    paddingHorizontal: 4,
    paddingTop: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8
  },
  heroFootnoteText: {
    color: "#88857D",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.1
  },
  promiseStrip: {
    paddingHorizontal: 22,
    paddingVertical: 25,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
    gap: 19,
    backgroundColor: colors.white
  },
  promiseItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10
  },
  promiseDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#A99E89"
  },
  promiseText: {
    color: "#77756F",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.6
  },
  section: {
    paddingTop: 72,
    paddingBottom: 76,
    backgroundColor: colors.white
  },
  sectionHeading: {
    marginBottom: 24
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 33,
    lineHeight: 40,
    letterSpacing: -1.5,
    fontWeight: "500",
    marginTop: 11
  },
  sectionSubtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 20,
    marginTop: 10
  },
  collectionHeaderLink: {
    alignItems: "flex-end",
    marginTop: -8,
    marginBottom: 18
  },
  smallTextLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  smallTextLinkLabel: {
    color: colors.ink,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5
  },
  collectionLoading: {
    height: 220,
    alignItems: "center",
    justifyContent: "center"
  },
  collectionList: {
    gap: 18
  },
  collectionCard: {
    height: 410,
    backgroundColor: "#E8E5DE",
    overflow: "hidden",
    justifyContent: "flex-end",
    position: "relative"
  },
  collectionImage: {
    ...StyleSheet.absoluteFill,
    width: "100%",
    height: "100%"
  },
  collectionImageFallback: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#D7D2C8"
  },
  collectionShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.32)"
  },
  collectionInfo: {
    padding: 23,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between"
  },
  collectionText: {
    flex: 1,
    paddingRight: 12
  },
  collectionNumber: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 2
  },
  collectionName: {
    color: colors.white,
    fontSize: 35,
    lineHeight: 42,
    letterSpacing: -1.2,
    fontWeight: "500",
    marginTop: 10
  },
  collectionCount: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 11,
    marginTop: 8
  },
  collectionArrow: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center"
  },
  emptyState: {
    backgroundColor: "#F5F4F1",
    padding: 30,
    alignItems: "center"
  },
  emptyStateText: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 20
  },
  productsSection: {
    backgroundColor: "#F5F4F1"
  },
  productHeaderLink: {
    alignItems: "flex-end",
    marginTop: -8,
    marginBottom: 20
  },
  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 30
  },
  productCard: {
    minWidth: 0
  },
  productImageWrap: {
    aspectRatio: 0.75,
    backgroundColor: "#E5E2DC",
    position: "relative",
    overflow: "hidden"
  },
  productImage: {
    width: "100%",
    height: "100%"
  },
  productImageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E5E2DC"
  },
  fallbackLogo: {
    color: "#A8A39A",
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 2
  },
  featuredTag: {
    position: "absolute",
    top: 10,
    left: 9,
    backgroundColor: "#FFFFFF",
    color: colors.ink,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1,
    overflow: "hidden"
  },
  productDiscount: {
    position: "absolute",
    top: 10,
    right: 9,
    backgroundColor: colors.ink,
    color: "#FFFFFF",
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontSize: 8,
    fontWeight: "800",
    overflow: "hidden"
  },
  productQuickArrow: {
    position: "absolute",
    bottom: 11,
    right: 11,
    width: 37,
    height: 37,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center"
  },
  productCategory: {
    color: "#99958D",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 13
  },
  productName: {
    color: colors.ink,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 7
  },
  productPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8
  },
  productPrice: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800"
  },
  productOldPrice: {
    color: "#99958D",
    fontSize: 10,
    textDecorationLine: "line-through"
  },
  productSkeletonImage: {
    aspectRatio: 0.75,
    backgroundColor: "#E7E4DE"
  },
  skeletonLine: {
    width: "75%",
    height: 8,
    backgroundColor: "#E7E4DE",
    marginTop: 12
  },
  skeletonLineShort: {
    width: "45%",
    marginTop: 8
  },
  errorState: {
    alignItems: "center",
    paddingVertical: 38,
    gap: 12
  },
  errorText: {
    color: "#A33A32",
    fontSize: 12,
    textAlign: "center"
  },
  errorHint: {
    color: colors.muted,
    fontSize: 11,
    textAlign: "center"
  },
  retryButton: {
    borderWidth: 1,
    borderColor: colors.ink,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 5
  },
  retryText: {
    color: colors.ink,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2
  },
  textLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    alignSelf: "center",
    marginTop: 37,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
    paddingBottom: 9
  },
  textLinkLabel: {
    color: colors.ink,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5
  },
  philosophySection: {
    backgroundColor: colors.dark,
    paddingTop: 70,
    paddingBottom: 65
  },
  philosophyContent: {
    paddingBottom: 38
  },
  darkEyebrow: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2.8
  },
  philosophyTitle: {
    color: "#FFFFFF",
    fontSize: 54,
    lineHeight: 59,
    letterSpacing: -2.8,
    fontWeight: "500",
    marginTop: 27
  },
  philosophyItalic: {
    color: colors.gold,
    fontStyle: "italic",
    fontWeight: "400",
    fontFamily: "serif"
  },
  philosophyDescription: {
    color: "rgba(255,255,255,0.62)",
    fontSize: 13,
    lineHeight: 24,
    marginTop: 24
  },
  philosophyLink: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 17,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.5)",
    paddingBottom: 11,
    marginTop: 29
  },
  philosophyLinkText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5
  },
  philosophyImages: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    alignItems: "flex-start"
  },
  philosophyImage: {
    flex: 1,
    aspectRatio: 0.78,
    opacity: 0.88
  },
  philosophyImageOne: {
    marginTop: 0
  },
  philosophyImageTwo: {
    marginTop: 42
  },
  differenceSection: {
    paddingTop: 78,
    paddingBottom: 82
  },
  centerHeading: {
    alignItems: "center",
    marginBottom: 49
  },
  differenceList: {
    gap: 43
  },
  differenceItem: {
    alignItems: "center"
  },
  differenceNumber: {
    color: "#B7B2A9",
    fontSize: 10,
    letterSpacing: 2
  },
  differenceTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "600",
    marginTop: 14
  },
  differenceDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 10,
    maxWidth: 280
  },
  finalCta: {
    backgroundColor: colors.ctaBackground,
    paddingHorizontal: 24,
    paddingVertical: 76,
    alignItems: "center"
  },
  finalCtaTitle: {
    color: colors.ink,
    fontSize: 46,
    lineHeight: 53,
    letterSpacing: -2.2,
    fontWeight: "500",
    textAlign: "center",
    marginTop: 19
  },
  finalCtaItalic: {
    fontStyle: "italic",
    fontWeight: "400",
    fontFamily: "serif"
  },
  finalCtaDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 320,
    marginTop: 19
  },
  finalCtaButton: {
    minHeight: 54,
    backgroundColor: colors.ink,
    paddingHorizontal: 23,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 22,
    marginTop: 31
  }
});