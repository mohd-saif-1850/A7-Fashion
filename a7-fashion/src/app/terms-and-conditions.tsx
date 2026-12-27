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
        title: "1. Acceptance of Terms",
        icon: "document-text-outline",
        content: [
            "By accessing or using the A7 FASHION website, you agree to comply with these Terms and Conditions.",
            "If you do not agree with any part of these terms, please discontinue using our website.",
            "We may update these terms from time to time. Updated terms will be published on this page."
        ]
    },
    {
        title: "2. Eligibility and User Accounts",
        icon: "person-outline",
        content: [
            "You must provide accurate and complete information when creating an account or placing an order.",
            "You are responsible for maintaining the confidentiality of your login credentials.",
            "You must notify us if you suspect unauthorized access to your account.",
            "We reserve the right to restrict or suspend accounts involved in fraudulent, abusive, or unlawful activity."
        ]
    },
    {
        title: "3. Products and Availability",
        icon: "bag-outline",
        content: [
            "We make reasonable efforts to display product descriptions, images, colours, and sizes accurately.",
            "Actual product colours may vary slightly due to screen settings, lighting, and device displays.",
            "Product availability may change without prior notice.",
            "We reserve the right to limit quantities or discontinue products at our discretion."
        ]
    },
    {
        title: "4. Pricing and Payments",
        icon: "card-outline",
        content: [
            "All prices displayed on the website are in Indian Rupees (INR), unless stated otherwise.",
            "Applicable taxes and delivery charges will be displayed during checkout where applicable.",
            "We support the payment methods displayed on the checkout page, which may include online payments and Cash on Delivery.",
            "Online payments are processed through third-party payment providers. A7 FASHION does not store your complete card details.",
            "If a payment fails or is not confirmed, the order may remain unpaid or be cancelled.",
            "If a clear pricing or listing error occurs, we will contact you and provide an appropriate resolution in accordance with applicable law."
        ]
    },
    {
        title: "5. Orders and Order Confirmation",
        icon: "cube-outline",
        content: [
            "Placing an order represents your request to purchase the selected products.",
            "An order confirmation does not guarantee acceptance if payment, stock, or verification issues arise.",
            "We may contact you to verify order details, delivery information, or payment status.",
            "We reserve the right to cancel suspicious, fraudulent, or incorrectly priced orders, subject to applicable law and refund obligations."
        ]
    },
    {
        title: "6. Shipping and Delivery",
        icon: "car-outline",
        content: [
            "Orders are shipped to the delivery address provided during checkout.",
            "Estimated delivery dates are indicative and may vary due to courier delays, weather, operational issues, or other circumstances.",
            "Customers should provide a complete and accurate delivery address and contact number.",
            "Delivery may require confirmation through an OTP or other verification method where applicable.",
            "A7 FASHION is not responsible for delays caused by incorrect address details or circumstances beyond reasonable control, without affecting statutory customer rights."
        ]
    },
    {
        title: "7. Returns, Exchanges and Refunds",
        icon: "refresh-outline",
        content: [
            "Eligible products may be returned within 3 days (72 hours) from the date of delivery, subject to our Return and Refund Policy.",
            "Products must generally be unused, unworn, unwashed, and returned with original tags and packaging.",
            "Damaged, defective, or incorrect products should be reported within 48 hours of delivery, with supporting photographs or videos.",
            "All returns are subject to verification and inspection.",
            "Approved refunds are initiated after inspection. The time taken for the amount to reach your account depends on the payment provider or bank.",
            "Please read our Return and Refund Policy for complete eligibility conditions and procedures."
        ],
        returnLink: true
    },
    {
        title: "8. Cancellations",
        icon: "close-circle-outline",
        content: [
            "Customers may request cancellation before an order is dispatched.",
            "Once an order has been dispatched, cancellation may no longer be available through the website.",
            "If an order cannot be fulfilled, we will communicate the cancellation and process any applicable refund.",
            "Refunds for prepaid cancelled orders will be initiated to the original payment method wherever possible."
        ]
    },
    {
        title: "9. Offers, Discounts and Rewards",
        icon: "shield-checkmark-outline",
        content: [
            "Promotional offers, discount codes, referral rewards, and wallet benefits are subject to their individual terms.",
            "Offers may have eligibility conditions, expiry dates, minimum order values, or usage limits.",
            "Promotional benefits cannot be exchanged for cash unless explicitly stated.",
            "We reserve the right to investigate misuse or fraudulent activity involving promotional benefits.",
            "Any change or withdrawal of an offer will be handled in accordance with applicable law and the terms communicated for that offer."
        ]
    },
    {
        title: "10. Website Usage and Prohibited Activities",
        icon: "lock-closed-outline",
        content: [
            "You agree not to misuse the website, attempt unauthorized access, or interfere with its operation.",
            "You must not use the website for fraudulent, unlawful, or misleading activities.",
            "You must not upload malicious code, spam, or harmful content.",
            "You must not attempt to copy, scrape, exploit, or disrupt website systems without authorization."
        ]
    },
    {
        title: "11. Intellectual Property",
        icon: "document-outline",
        content: [
            "Website content, branding, logos, graphics, text, design elements, and other materials are owned by or licensed to A7 FASHION.",
            "You may not reproduce, distribute, modify, or commercially use our content without prior written permission."
        ]
    },
    {
        title: "12. Limitation of Liability",
        icon: "shield-outline",
        content: [
            "We make reasonable efforts to keep our website available and information accurate.",
            "We are not liable for temporary website interruptions caused by maintenance, technical failures, or third-party services, to the extent permitted by law.",
            "Nothing in these terms excludes or limits liability that cannot legally be excluded or limited under applicable Indian law."
        ]
    },
    {
        title: "13. Privacy and Personal Information",
        icon: "lock-closed-outline",
        content: [
            "Personal information collected through the website is handled in accordance with our Privacy Policy and applicable Indian data protection laws.",
            "We may use necessary information to process orders, provide customer support, arrange deliveries, and prevent fraud.",
            "Third-party payment and delivery providers may process information necessary to provide their services."
        ]
    },
    {
        title: "14. Governing Law and Disputes",
        icon: "document-text-outline",
        content: [
            "These Terms and Conditions are governed by the laws of India.",
            "Any disputes will be handled by the competent courts and authorities in accordance with applicable law.",
            "Nothing in these terms limits your right to seek remedies available under Indian consumer protection laws."
        ]
    },
    {
        title: "15. Contact Information",
        icon: "person-outline",
        content: [
            "For questions, complaints, or assistance regarding these terms, contact our support team.",
            "Phone: +91 9259692472",
            "Address: Kamaliya Chauraha, Pilibhit, Uttar Pradesh, India - 262001"
        ]
    }
] as const;

export default function TermsAndConditions() {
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
                        <Ionicons
                            name="arrow-back"
                            size={20}
                            color="#FFFFFF"
                        />
                        <Text style={styles.backText}>
                            Back to Home
                        </Text>
                    </TouchableOpacity>

                    <Text style={styles.eyebrow}>
                        A7 FASHION · LEGAL
                    </Text>

                    <Text style={styles.heroTitle}>
                        Terms &
                        {"\n"}
                        <Text style={styles.heroTitleGold}>
                            Conditions
                        </Text>
                    </Text>

                    <Text style={styles.heroDescription}>
                        These terms explain the rules and conditions that
                        apply when you browse, shop, or interact with
                        A7 FASHION.
                    </Text>

                    <Text style={styles.heroNote}>
                        Please review these terms before using our website.
                    </Text>
                </View>

                <View style={styles.content}>
                    <View style={styles.welcomeSection}>
                        <Text style={styles.welcomeTitle}>
                            Welcome to A7 FASHION
                        </Text>

                        <Text style={styles.paragraph}>
                            By visiting or purchasing from a7fashion.in,
                            you agree to these Terms and Conditions.
                            These terms apply to all visitors, customers,
                            and users of our website.
                        </Text>
                    </View>

                    {sections.map((section) => (
                        <View
                            key={section.title}
                            style={styles.section}
                        >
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

                            {"returnLink" in section &&
                                section.returnLink && (
                                    <TouchableOpacity
                                        style={styles.policyLink}
                                        onPress={() =>
                                            router.push(
                                                "/return-policy" as never
                                            )
                                        }
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.policyLinkText}>
                                            Read Return & Refund Policy
                                        </Text>

                                        <Ionicons
                                            name="arrow-forward"
                                            size={16}
                                            color="#9B7D4D"
                                        />
                                    </TouchableOpacity>
                                )}
                        </View>
                    ))}

                    <View style={styles.supportCard}>
                        <Text style={styles.supportEyebrow}>
                            A7 FASHION
                        </Text>

                        <Text style={styles.supportTitle}>
                            Need help?
                        </Text>

                        <Text style={styles.supportDescription}>
                            If you have questions about these Terms and
                            Conditions, our team is here to assist you.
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
                                WhatsApp Support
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
                                Call Us
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={styles.contactLink}
                        onPress={() =>
                            router.push("/contact" as never)
                        }
                    >
                        <Text style={styles.contactLinkText}>
                            Contact A7 FASHION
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
        paddingBottom: 35
    },
    hero: {
        backgroundColor: "#171715",
        paddingHorizontal: 22,
        paddingTop: 24,
        paddingBottom: 35
    },
    backButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        marginBottom: 40
    },
    backText: {
        color: "#FFFFFF",
        fontSize: 13,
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
        fontSize: 39,
        fontWeight: "700",
        lineHeight: 48
    },
    heroTitleGold: {
        color: "#C5A878"
    },
    heroDescription: {
        color: "#B8B5AD",
        fontSize: 14,
        lineHeight: 25,
        marginTop: 18
    },
    heroNote: {
        color: "#89857D",
        fontSize: 11,
        lineHeight: 19,
        marginTop: 22
    },
    content: {
        paddingHorizontal: 21,
        paddingTop: 29
    },
    welcomeSection: {
        borderBottomWidth: 1,
        borderBottomColor: "#E8E4DC",
        paddingBottom: 25,
        marginBottom: 29
    },
    welcomeTitle: {
        color: "#20201E",
        fontSize: 23,
        fontWeight: "700"
    },
    paragraph: {
        color: "#77736B",
        fontSize: 13,
        lineHeight: 24,
        marginTop: 13
    },
    section: {
        borderBottomWidth: 1,
        borderBottomColor: "#E8E4DC",
        paddingBottom: 26,
        marginBottom: 28
    },
    sectionHeading: {
        flexDirection: "row",
        alignItems: "center",
        gap: 11,
        marginBottom: 18
    },
    sectionTitle: {
        color: "#20201E",
        fontSize: 18,
        fontWeight: "700",
        flex: 1
    },
    listItem: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        marginBottom: 13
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
    policyLink: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        marginTop: 10,
        alignSelf: "flex-start"
    },
    policyLinkText: {
        color: "#9B7D4D",
        fontSize: 13,
        fontWeight: "700",
        textDecorationLine: "underline"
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
        fontSize: 29,
        fontWeight: "700",
        marginTop: 15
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
    contactLink: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 7,
        marginTop: 27
    },
    contactLinkText: {
        color: "#9B7D4D",
        fontSize: 13,
        fontWeight: "700",
        textDecorationLine: "underline"
    }
});