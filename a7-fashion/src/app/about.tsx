import { useRouter } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const colors = {
  ink: "#171717",
  paper: "#F7F6F3",
  gold: "#C5A878",
  muted: "#77756F",
  white: "#FFFFFF",
  soft: "#F3F1EC",
};

const collectionItems = [
  {
    icon: "layers-outline" as const,
    title: "Jackets",
    description:
      "Discover jackets in different colours and styles to complement your wardrobe.",
  },
  {
    icon: "compass-outline" as const,
    title: "Sportswear",
    description:
      "Explore men's sportswear designed for everyday style and comfort.",
  },
  {
    icon: "heart-outline" as const,
    title: "Everyday Wear",
    description:
      "Find clothing that fits your personal style and everyday preferences.",
  },
];

export default function AboutScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const horizontalPadding = width >= 700 ? 48 : 24;

  const openShop = () => router.push("/shop" as never);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.heroCircleOne} />
        <View style={styles.heroCircleTwo} />
        <View style={styles.heroCircleThree} />

        <View style={[styles.heroInner, { paddingHorizontal: horizontalPadding }]}>
          <Text style={styles.goldEyebrow}>THE STORY BEHIND THE BRAND</Text>
          <Text style={styles.heroTitle}>
            More Than{"\n"}Just Clothing.
          </Text>
          <Text style={styles.heroDescription}>
            A7 FASHION brings together style, comfort and everyday wear. A
            brand built around the way people dress and express themselves.
          </Text>
          <Pressable style={styles.lightButton} onPress={openShop}>
            <Text style={styles.lightButtonText}>EXPLORE COLLECTION</Text>
            <Ionicons name="arrow-up-outline" size={17} color={colors.ink} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.section, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.twoColumn}>
          <View style={styles.whoContent}>
            <Text style={styles.eyebrow}>01 / WHO WE ARE</Text>
            <Text style={styles.sectionTitle}>
              Introducing{"\n"}A7 FASHION.
            </Text>
            <Text style={styles.bodyText}>
              A7 FASHION is a clothing brand focused on bringing together
              style, comfort and everyday wear.
            </Text>
            <Text style={[styles.bodyText, styles.paragraphGap]}>
              Our collection features jackets, sportswear and other clothing
              designed for people who want to express their style through what
              they wear.
            </Text>
          </View>

          <View style={styles.quoteCard}>
            <View style={styles.quoteAccent} />
            <Text style={styles.quoteText}>
              “Style is a way to express who you are.”
            </Text>
            <View style={styles.quoteSignature}>
              <View style={styles.quoteLine} />
              <Text style={styles.quoteBrand}>A7 FASHION</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.collectionSection}>
        <View style={[styles.sectionInner, { paddingHorizontal: horizontalPadding }]}>
          <Text style={styles.eyebrow}>02 / WHAT WE OFFER</Text>
          <Text style={styles.sectionTitle}>Our Collection.</Text>
          <Text style={styles.bodyText}>
            Explore clothing that brings together different styles, colours
            and everyday essentials.
          </Text>

          <View style={styles.collectionGrid}>
            {collectionItems.map((item, index) => (
              <Pressable
                key={item.title}
                style={[
                  styles.collectionCard,
                  index === 2 && styles.lastCollectionCard,
                ]}
                onPress={openShop}
              >
                <Ionicons name={item.icon} size={25} color={colors.gold} />
                <Text style={styles.collectionTitle}>{item.title}</Text>
                <Text style={styles.collectionDescription}>
                  {item.description}
                </Text>
                <View style={styles.cardExplore}>
                  <Text style={styles.cardExploreText}>EXPLORE</Text>
                  <Ionicons name="arrow-forward" size={14} color={colors.ink} />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <View style={[styles.section, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.experienceRow}>
          <View style={styles.experienceHeading}>
            <Text style={styles.eyebrow}>03 / THE EXPERIENCE</Text>
            <Text style={styles.sectionTitle}>
              Shopping Made{"\n"}Simple.
            </Text>
          </View>
          <View style={styles.experienceCopy}>
            <Text style={styles.bodyText}>
              A7 FASHION is being built to make discovering and purchasing
              clothing simple.
            </Text>
            <Text style={[styles.bodyText, styles.paragraphGap]}>
              Customers can explore collections, view product details, choose
              their preferred options and place orders through a smooth
              shopping experience.
            </Text>
            <Pressable style={styles.textLink} onPress={openShop}>
              <Text style={styles.textLinkText}>START EXPLORING</Text>
              <Ionicons name="arrow-forward" size={15} color={colors.ink} />
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.visionSection}>
        <View style={styles.visionContent}>
          <Text style={styles.goldEyebrow}>04 / OUR VISION</Text>
          <Text style={styles.visionTitle}>
            Building a Brand.{"\n"}Defining a Style.
          </Text>
          <Text style={styles.visionDescription}>
            To build A7 FASHION into a trusted clothing brand where quality,
            style and customer experience come together.
          </Text>
          <Text style={styles.visionDescription}>
            A7 FASHION is more than a place to shop. It is a brand built around
            the way people dress and express themselves.
          </Text>
          <Pressable style={styles.lightButton} onPress={openShop}>
            <Text style={styles.lightButtonText}>SHOP A7 FASHION</Text>
            <Ionicons name="arrow-up-outline" size={17} color={colors.ink} />
          </Pressable>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerEyebrow}>A7 FASHION</Text>
        <Text style={styles.footerTitle}>Redefine Your Style.</Text>
        <View style={styles.footerLinks}>
          <Pressable onPress={openShop}>
            <Text style={styles.footerLink}>SHOP</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/new-arrivals" as never)}>
            <Text style={styles.footerLink}>NEW ARRIVALS</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/contact" as never)}>
            <Text style={styles.footerLink}>CONTACT</Text>
          </Pressable>
        </View>
        <Pressable
          style={styles.websiteLink}
          onPress={() => router.push("/about" as never)}
        >
          <Text style={styles.websiteText}>a7fashion.in</Text>
          <Ionicons name="globe-outline" size={13} color="#99958D" />
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },
  content: {
    paddingBottom: 0,
  },
  hero: {
    minHeight: 540,
    backgroundColor: colors.ink,
    justifyContent: "center",
    overflow: "hidden",
    paddingVertical: 75,
  },
  heroInner: {
    width: "100%",
    zIndex: 2,
  },
  heroCircleOne: {
    position: "absolute",
    width: 500,
    height: 500,
    borderRadius: 250,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    right: -320,
    top: 20,
  },
  heroCircleTwo: {
    position: "absolute",
    width: 380,
    height: 380,
    borderRadius: 190,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    right: -250,
    top: 80,
  },
  heroCircleThree: {
    position: "absolute",
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    right: -180,
    top: 145,
  },
  goldEyebrow: {
    color: colors.gold,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 3.2,
    lineHeight: 17,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 53,
    lineHeight: 62,
    fontFamily: "serif",
    marginTop: 27,
    letterSpacing: -1.5,
  },
  heroDescription: {
    color: "#A3A3A3",
    fontSize: 13,
    lineHeight: 25,
    maxWidth: 470,
    marginTop: 24,
  },
  lightButton: {
    minHeight: 50,
    paddingHorizontal: 19,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 18,
    marginTop: 30,
  },
  lightButtonText: {
    color: colors.ink,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  section: {
    paddingTop: 76,
    paddingBottom: 80,
    backgroundColor: colors.white,
  },
  twoColumn: {
    gap: 38,
  },
  whoContent: {
    flex: 1,
  },
  eyebrow: {
    color: "#A78C61",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2.5,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 39,
    lineHeight: 47,
    fontFamily: "serif",
    marginTop: 19,
    letterSpacing: -0.8,
  },
  bodyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 25,
    marginTop: 22,
  },
  paragraphGap: {
    marginTop: 15,
  },
  quoteCard: {
    backgroundColor: colors.soft,
    paddingHorizontal: 28,
    paddingVertical: 42,
    position: "relative",
    marginTop: 2,
  },
  quoteAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 65,
    height: 4,
    backgroundColor: colors.gold,
  },
  quoteText: {
    color: "#292929",
    fontFamily: "serif",
    fontSize: 31,
    lineHeight: 43,
  },
  quoteSignature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 31,
  },
  quoteLine: {
    width: 34,
    height: 1,
    backgroundColor: colors.gold,
  },
  quoteBrand: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2.2,
  },
  collectionSection: {
    backgroundColor: colors.paper,
    paddingVertical: 76,
  },
  sectionInner: {
    width: "100%",
  },
  collectionGrid: {
    marginTop: 35,
    gap: 1,
    backgroundColor: "#E3E0DA",
  },
  collectionCard: {
    backgroundColor: colors.paper,
    paddingHorizontal: 26,
    paddingVertical: 30,
    minHeight: 220,
  },
  lastCollectionCard: {
    borderBottomWidth: 0,
  },
  collectionTitle: {
    color: colors.ink,
    fontSize: 27,
    fontFamily: "serif",
    marginTop: 27,
  },
  collectionDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 22,
    marginTop: 13,
    maxWidth: 330,
  },
  cardExplore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 22,
  },
  cardExploreText: {
    color: colors.ink,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  experienceRow: {
    gap: 34,
  },
  experienceHeading: {
    flex: 1,
  },
  experienceCopy: {
    flex: 1,
  },
  textLink: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
    paddingBottom: 9,
    marginTop: 25,
  },
  textLinkText: {
    color: colors.ink,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  visionSection: {
    backgroundColor: colors.ink,
    paddingHorizontal: 25,
    paddingVertical: 85,
    alignItems: "center",
  },
  visionContent: {
    width: "100%",
    maxWidth: 850,
    alignItems: "center",
  },
  visionTitle: {
    color: colors.white,
    fontFamily: "serif",
    fontSize: 39,
    lineHeight: 49,
    textAlign: "center",
    marginTop: 25,
  },
  visionDescription: {
    color: "#A3A3A3",
    fontSize: 13,
    lineHeight: 25,
    textAlign: "center",
    maxWidth: 600,
    marginTop: 24,
  },
  footer: {
    backgroundColor: colors.paper,
    paddingHorizontal: 24,
    paddingVertical: 55,
    alignItems: "center",
  },
  footerEyebrow: {
    color: "#99958D",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 3,
  },
  footerTitle: {
    color: colors.ink,
    fontSize: 32,
    fontFamily: "serif",
    textAlign: "center",
    marginTop: 19,
  },
  footerLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 25,
    marginTop: 30,
  },
  footerLink: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  websiteLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 28,
  },
  websiteText: {
    color: "#99958D",
    fontSize: 11,
  },
});
