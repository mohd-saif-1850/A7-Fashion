import React from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

const phoneNumber = "9259692472";
const whatsappNumber = "919259692472";

const colors = {
  black: "#171717",
  white: "#FFFFFF",
  beige: "#C5A878",
  background: "#F7F6F3",
  iconBackground: "#F4F2ED",
  muted: "#929292",
  border: "#E5E3DF",
};

export default function ContactScreen() {
  const router = useRouter();

  const openPhone = () => {
    Linking.openURL(`tel:+91${phoneNumber}`);
  };

  const openWhatsApp = (message?: string) => {
    const url = `https://wa.me/${whatsappNumber}${
      message ? `?text=${encodeURIComponent(message)}` : ""
    }`;
    Linking.openURL(url);
  };

  const openLocation = () => {
    Linking.openURL(
      "https://www.google.com/maps/search/?api=1&query=Kamaliya+Chauraha%2C+Pilibhit%2C+Uttar+Pradesh+262001"
    );
  };

  const openWebsite = () => {
    Linking.openURL("https://a7fashion.in");
  };

  const InfoItem = ({
    icon,
    title,
    children,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    children: React.ReactNode;
  }) => (
    <View style={styles.infoItem}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={20} color={colors.black} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{title}</Text>
        {children}
      </View>
    </View>
  );

  const PolicyItem = ({
    title,
    subtitle,
    onPress,
  }: {
    title: string;
    subtitle: string;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={styles.policyItem}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={styles.policyIcon}>
        <Ionicons name="document-text-outline" size={19} color="#777777" />
      </View>
      <View style={styles.policyText}>
        <Text style={styles.policyTitle}>{title}</Text>
        <Text style={styles.policySubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="arrow-up-outline" size={19} color={colors.black} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <View style={styles.headerCircleOne} />
          <View style={styles.headerCircleTwo} />

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={21} color={colors.white} />
          </TouchableOpacity>

          <Text style={styles.eyebrow}>A7 / WE'RE HERE TO HELP</Text>
          <Text style={styles.heroTitle}>Let's Talk.</Text>
          <Text style={styles.heroDescription}>
            Have a question about our collection, your order, or anything
            else? We'd love to hear from you.
          </Text>
        </View>

        <View style={styles.mainContent}>
          <Text style={styles.sectionEyebrow}>GET IN TOUCH</Text>
          <Text style={styles.sectionTitle}>
            We'd love to hear from you.
          </Text>
          <Text style={styles.sectionDescription}>
            Whether you need help choosing a product or have a question
            about an order, get in touch with A7 FASHION.
          </Text>

          <View style={styles.contactList}>
            <InfoItem icon="call-outline" title="CALL US">
              <TouchableOpacity onPress={openPhone}>
                <Text style={styles.infoValue}>+91 {phoneNumber}</Text>
              </TouchableOpacity>
              <Text style={styles.infoHint}>Contact us for assistance.</Text>
            </InfoItem>

            <InfoItem icon="location-outline" title="OUR LOCATION">
              <Text style={styles.infoValue}>
                Kamaliya Chauraha, Pilibhit, Uttar Pradesh, India - 262001
              </Text>
              <TouchableOpacity
                style={styles.inlineAction}
                onPress={openLocation}
              >
                <Text style={styles.inlineActionText}>GET DIRECTIONS</Text>
                <Ionicons
                  name="arrow-up-outline"
                  size={14}
                  color={colors.black}
                />
              </TouchableOpacity>
            </InfoItem>

            <InfoItem icon="chatbubble-ellipses-outline" title="WHATSAPP">
              <Text style={styles.infoValue}>Chat with A7 FASHION</Text>
              <TouchableOpacity
                style={styles.inlineAction}
                onPress={() => openWhatsApp()}
              >
                <Text style={styles.inlineActionText}>
                  START A CONVERSATION
                </Text>
                <Ionicons
                  name="arrow-up-outline"
                  size={14}
                  color={colors.black}
                />
              </TouchableOpacity>
            </InfoItem>
          </View>

          <View style={styles.supportCard}>
            <Text style={styles.sectionEyebrow}>CUSTOMER SUPPORT</Text>
            <Text style={styles.supportTitle}>How can we help?</Text>
            <Text style={styles.supportDescription}>
              For questions about products, orders, returns, or general
              assistance, contact us directly.
            </Text>

            <TouchableOpacity
              style={styles.whatsappButton}
              activeOpacity={0.85}
              onPress={() =>
                openWhatsApp(
                  "Hello A7 FASHION, I need some assistance."
                )
              }
            >
              <Ionicons
                name="logo-whatsapp"
                size={19}
                color={colors.white}
              />
              <Text style={styles.whatsappButtonText}>
                CONTACT US ON WHATSAPP
              </Text>
              <Ionicons
                name="arrow-up-outline"
                size={17}
                color={colors.white}
              />
            </TouchableOpacity>

            <View style={styles.divider} />

            <Text style={styles.sectionEyebrow}>CUSTOMER INFORMATION</Text>

            <View style={styles.policyList}>
              <PolicyItem
                title="Return & Refund Policy"
                subtitle="Read our return information"
                onPress={() => router.push("/return-policy" as never)}
              />
              <View style={styles.policyDivider} />
              <PolicyItem
                title="Terms & Conditions"
                subtitle="Understand our terms of service"
                onPress={() => router.push("/terms-and-conditions" as never)}
              />
            </View>

            <View style={styles.supportFooter}>
              <Text style={styles.supportFooterText}>
                A7 FASHION CUSTOMER SUPPORT
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomSection}>
          <Text style={styles.bottomEyebrow}>A7 FASHION</Text>
          <Text style={styles.bottomTitle}>Redefine Your Style.</Text>
          <TouchableOpacity
            style={styles.websiteButton}
            onPress={openWebsite}
          >
            <Text style={styles.websiteButtonText}>
              EXPLORE OUR WEBSITE
            </Text>
            <Ionicons
              name="arrow-up-outline"
              size={15}
              color={colors.black}
            />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: colors.black,
    paddingHorizontal: 25,
    paddingTop: 28,
    paddingBottom: 65,
    overflow: "hidden",
  },
  backButton: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 38,
  },
  headerCircleOne: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    right: -150,
    top: -120,
  },
  headerCircleTwo: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    right: -110,
    top: -80,
  },
  eyebrow: {
    color: colors.beige,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 3,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 54,
    fontWeight: "300",
    marginTop: 22,
    letterSpacing: -2,
  },
  heroDescription: {
    color: "#A5A5A5",
    fontSize: 13,
    lineHeight: 24,
    marginTop: 15,
    maxWidth: 310,
  },
  mainContent: {
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 45,
  },
  sectionEyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2.5,
  },
  sectionTitle: {
    color: colors.black,
    fontSize: 29,
    fontWeight: "400",
    marginTop: 15,
    lineHeight: 37,
  },
  sectionDescription: {
    color: "#777777",
    fontSize: 13,
    lineHeight: 24,
    marginTop: 14,
  },
  contactList: {
    marginTop: 38,
    gap: 32,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 17,
  },
  infoIcon: {
    width: 47,
    height: 47,
    backgroundColor: colors.iconBackground,
    justifyContent: "center",
    alignItems: "center",
  },
  infoContent: {
    flex: 1,
    paddingTop: 3,
  },
  infoLabel: {
    fontSize: 10,
    color: colors.muted,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 9,
  },
  infoValue: {
    color: colors.black,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 23,
  },
  infoHint: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
  },
  inlineAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 13,
    alignSelf: "flex-start",
  },
  inlineActionText: {
    color: colors.black,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    textDecorationLine: "underline",
  },
  supportCard: {
    backgroundColor: colors.background,
    padding: 22,
    marginTop: 55,
  },
  supportTitle: {
    color: colors.black,
    fontSize: 29,
    fontWeight: "400",
    marginTop: 20,
  },
  supportDescription: {
    color: "#777777",
    fontSize: 12,
    lineHeight: 23,
    marginTop: 13,
  },
  whatsappButton: {
    backgroundColor: colors.black,
    minHeight: 55,
    marginTop: 26,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  whatsappButtonText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    flexShrink: 1,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 30,
  },
  policyList: {
    marginTop: 22,
  },
  policyItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    gap: 12,
  },
  policyIcon: {
    width: 28,
    alignItems: "center",
  },
  policyText: {
    flex: 1,
  },
  policyTitle: {
    color: colors.black,
    fontSize: 12,
    fontWeight: "600",
  },
  policySubtitle: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 5,
  },
  policyDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  supportFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 25,
    paddingTop: 20,
  },
  supportFooterText: {
    color: "#777777",
    fontSize: 10,
    letterSpacing: 1,
  },
  bottomSection: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 42,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  bottomEyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 3,
  },
  bottomTitle: {
    color: colors.black,
    fontSize: 30,
    fontWeight: "400",
    marginTop: 17,
    textAlign: "center",
  },
  websiteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 22,
  },
  websiteButtonText: {
    color: colors.black,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
});