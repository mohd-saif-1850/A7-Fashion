import { useRouter } from "expo-router";
import {
    Linking,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

const sections = [
    {
        title: "1. Return Window",
        icon: "time-outline",
        content: [
            "Customers can request a return within 3 days (72 hours) from the date the order is marked as delivered.",
            "Return requests submitted after this period may not be accepted, except where required by applicable law."
        ]
    },
    {
        title: "2. Return Eligibility",
        icon: "checkmark-circle-outline",
        content: [
            "The product must be unused, unworn, unwashed, and in its original condition.",
            "All original tags, labels, packaging, accessories, and invoices must be included.",
            "The product must not show signs of damage caused by the customer, misuse, alteration, or improper handling.",
            "Customers may request a return for eligible size or fit issues, subject to the product's return eligibility."
        ]
    },
    {
        title: "3. Damaged, Defective or Incorrect Products",
        icon: "shield-checkmark-outline",
        content: [
            "If you receive a damaged, defective, incomplete, or incorrect product, contact us within 48 hours of delivery.",
            "Please provide clear photographs or videos showing the issue, along with your order details.",
            "After verification, we will arrange an eligible replacement, exchange, or refund."
        ]
    },
    {
        title: "4. Non-Returnable Products",
        icon: "close-circle-outline",
        content: [
            "Products explicitly marked as non-returnable on their product page.",
            "Innerwear, socks, and other hygiene-sensitive products, where applicable.",
            "Products that have been washed, worn, used, altered, or damaged after delivery.",
            "Products returned without original tags, labels, or required packaging.",
            "Products damaged due to improper use or customer negligence."
        ]
    },
    {
        title: "5. Return and Refund Process",
        icon: "refresh-outline",
        content: [
            "Contact our support team with your order ID and reason for return.",
            "Our team will review your request and confirm whether the product is eligible.",
            "If approved, we will share the return instructions and pickup or shipping details.",
            "The returned product will be inspected after it reaches us.",
            "Once the return is approved, the refund will be initiated to the original payment method wherever possible."
        ]
    },
    {
        title: "6. Refund Timeline",
        icon: "cube-outline",
        content: [
            "Refunds are initiated after the returned product passes inspection.",
            "After initiation, the time taken for the amount to appear in your account depends on your bank, payment provider, or payment method.",
            "For Cash on Delivery orders, our team may request valid bank account or UPI details to process the refund.",
            "Any applicable refund deductions or non-refundable charges will be communicated before processing."
        ]
    }
] as const;

const highlights = [
    {
        icon: "time-outline",
        title: "3-Day Window",
        description: "Request a return within 72 hours of delivery."
    },
    {
        icon: "cube-outline",
        title: "Original Condition",
        description: "Keep products unused with their original tags."
    },
    {
        icon: "refresh-outline",
        title: "Verified Refunds",
        description: "Refunds are initiated after return inspection."
    }
] as const;

export default function ReturnPolicy() {
    const router = useRouter();

    const openWhatsApp = () => {
        Linking.openURL("https://wa.me/919259692472");
    };

    const callSupport = () => {
        Linking.openURL("tel:+919259692472");
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.hero}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
                        <Text style={styles.backText}>Back</Text>
                    </TouchableOpacity>

                    <Text style={styles.eyebrow}>
                        A7 FASHION · CUSTOMER CARE
                    </Text>

                    <Text style={styles.heroTitle}>
                        Return & Refund
                        {"\n"}
                        <Text style={styles.heroTitleGold}>Policy</Text>
                    </Text>

                    <Text style={styles.heroDescription}>
                        We want you to feel confident about every purchase.
                        If something isn't right, our return policy explains
                        how we can help.
                    </Text>

                    <View style={styles.windowCard}>
                        <Ionicons
                            name="time-outline"
                            size={25}
                            color="#C5A878"
                        />
                        <View style={styles.windowTextContainer}>
                            <Text style={styles.windowLabel}>
                                RETURN WINDOW
                            </Text>
                            <Text style={styles.windowValue}>
                                3 Days from Delivery
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.content}>
                    <Text style={styles.intro}>
                        Please read this policy carefully before placing an
                        order. By purchasing from A7 FASHION, you acknowledge
                        these return and refund conditions, subject to your
                        rights under applicable consumer protection laws.
                    </Text>

                    <View style={styles.highlights}>
                        {highlights.map((item) => (
                            <View key={item.title} style={styles.highlightCard}>
                                <Ionicons
                                    name={item.icon}
                                    size={27}
                                    color="#B39662"
                                />
                                <Text style={styles.highlightTitle}>
                                    {item.title}
                                </Text>
                                <Text style={styles.highlightDescription}>
                                    {item.description}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {sections.map((section) => (
                        <View key={section.title} style={styles.section}>
                            <View style={styles.sectionHeading}>
                                <Ionicons
                                    name={section.icon}
                                    size={23}
                                    color="#B39662"
                                />
                                <Text style={styles.sectionTitle}>
                                    {section.title}
                                </Text>
                            </View>

                            {section.content.map((item, index) => (
                                <View
                                    key={`${section.title}-${index}`}
                                    style={styles.listItem}
                                >
                                    <View style={styles.bullet} />
                                    <Text style={styles.listText}>
                                        {item}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    ))}

                    <View style={styles.supportCard}>
                        <Text style={styles.supportEyebrow}>
                            NEED ASSISTANCE?
                        </Text>

                        <Text style={styles.supportTitle}>
                            We're here to help.
                        </Text>

                        <Text style={styles.supportDescription}>
                            For return requests, refund questions, or help
                            with your order, contact our customer support team.
                        </Text>

                        <TouchableOpacity
                            style={styles.whatsappButton}
                            onPress={openWhatsApp}
                            activeOpacity={0.8}
                        >
                            <Ionicons
                                name="logo-whatsapp"
                                size={19}
                                color="#171715"
                            />
                            <Text style={styles.whatsappText}>
                                Contact on WhatsApp
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.callButton}
                            onPress={callSupport}
                            activeOpacity={0.8}
                        >
                            <Ionicons
                                name="call-outline"
                                size={19}
                                color="#FFFFFF"
                            />
                            <Text style={styles.callText}>
                                Call Customer Support
                            </Text>
                        </TouchableOpacity>

                        <Text style={styles.address}>
                            A7 FASHION · Kamaliya Chauraha, Pilibhit,
                            Uttar Pradesh - 262001
                        </Text>
                    </View>

                    <Text style={styles.disclaimer}>
                        A7 FASHION reserves the right to verify return requests
                        and inspect returned products. This policy does not
                        limit any rights available to customers under
                        applicable law.
                    </Text>

                    <TouchableOpacity
                        style={styles.contactLink}
                        onPress={() => router.push("/contact" as never)}
                    >
                        <Text style={styles.contactLinkText}>
                            Visit Contact Us
                        </Text>
                        <Ionicons
                            name="arrow-forward"
                            size={16}
                            color="#9B7D4D"
                        />
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FAF9F6"
    },
    scrollContent: {
        paddingBottom: 30
    },
    hero: {
        backgroundColor: "#171715",
        paddingHorizontal: 22,
        paddingTop: 25,
        paddingBottom: 35
    },
    backButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        marginBottom: 42
    },
    backText: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "500"
    },
    eyebrow: {
        color: "#C5A878",
        fontSize: 10,
        fontWeight: "800",
        letterSpacing: 2.5,
        marginBottom: 17
    },
    heroTitle: {
        color: "#FFFFFF",
        fontSize: 38,
        fontWeight: "700",
        lineHeight: 47
    },
    heroTitleGold: {
        color: "#C5A878"
    },
    heroDescription: {
        color: "#B8B5AD",
        fontSize: 14,
        lineHeight: 25,
        marginTop: 18,
        maxWidth: 330
    },
    windowCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 15,
        borderWidth: 1,
        borderColor: "rgba(197,168,120,0.4)",
        padding: 17,
        marginTop: 30,
        alignSelf: "flex-start"
    },
    windowTextContainer: {
        gap: 5
    },
    windowLabel: {
        color: "#A8A39A",
        fontSize: 10,
        letterSpacing: 1.8,
        fontWeight: "600"
    },
    windowValue: {
        color: "#FFFFFF",
        fontSize: 17,
        fontWeight: "700"
    },
    content: {
        paddingHorizontal: 21,
        paddingTop: 27
    },
    intro: {
        color: "#77736B",
        fontSize: 13,
        lineHeight: 24,
        paddingBottom: 25,
        borderBottomWidth: 1,
        borderBottomColor: "#E8E4DC"
    },
    highlights: {
        gap: 12,
        marginVertical: 25
    },
    highlightCard: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E8E4DC",
        padding: 20,
        gap: 9
    },
    highlightTitle: {
        color: "#20201E",
        fontSize: 18,
        fontWeight: "700"
    },
    highlightDescription: {
        color: "#77736B",
        fontSize: 13,
        lineHeight: 21
    },
    section: {
        borderBottomWidth: 1,
        borderBottomColor: "#E8E4DC",
        paddingBottom: 25,
        marginBottom: 27
    },
    sectionHeading: {
        flexDirection: "row",
        alignItems: "center",
        gap: 11,
        marginBottom: 18
    },
    sectionTitle: {
        color: "#20201E",
        fontSize: 19,
        fontWeight: "700",
        flex: 1
    },
    listItem: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        marginBottom: 13,
        paddingRight: 3
    },
    bullet: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: "#C5A878",
        marginTop: 8
    },
    listText: {
        flex: 1,
        color: "#77736B",
        fontSize: 13,
        lineHeight: 23
    },
    supportCard: {
        backgroundColor: "#171715",
        padding: 23,
        marginTop: 5
    },
    supportEyebrow: {
        color: "#C5A878",
        fontSize: 10,
        fontWeight: "800",
        letterSpacing: 2
    },
    supportTitle: {
        color: "#FFFFFF",
        fontSize: 28,
        fontWeight: "700",
        marginTop: 16
    },
    supportDescription: {
        color: "#AAA69D",
        fontSize: 13,
        lineHeight: 23,
        marginTop: 13
    },
    whatsappButton: {
        backgroundColor: "#C5A878",
        minHeight: 49,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
        marginTop: 25
    },
    whatsappText: {
        color: "#171715",
        fontSize: 13,
        fontWeight: "700"
    },
    callButton: {
        minHeight: 49,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.3)",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
        marginTop: 12
    },
    callText: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "600"
    },
    address: {
        color: "#89857D",
        fontSize: 11,
        lineHeight: 19,
        marginTop: 25
    },
    disclaimer: {
        color: "#99948A",
        fontSize: 11,
        lineHeight: 20,
        textAlign: "center",
        marginTop: 27
    },
    contactLink: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 7,
        marginTop: 23
    },
    contactLinkText: {
        color: "#9B7D4D",
        fontSize: 13,
        fontWeight: "700",
        textDecorationLine: "underline"
    }
});