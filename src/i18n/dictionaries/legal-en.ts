import type { LegalDocument } from "../types";

/**
 * Privacy policy and terms of use (English, the authoritative version).
 *
 * Based on the in-app "Terms & Policies" screen and on what the app actually does
 * (Firebase Auth with email/password or Google, Firestore, Storage, Cloud Messaging,
 * Remote Config, AdMob with a consent prompt, 7-day clean-up jobs).
 * Have the owner or a lawyer review it before publishing, and keep legal-hi.ts in step.
 */

export const privacyPolicy: LegalDocument = {
  title: "Privacy Policy",
  description:
    "What information the KitabMandi app collects, how it is used, how long it is kept and how to delete your account.",
  intro:
    "This policy explains what information the KitabMandi app collects, how we use it and the choices you have. KitabMandi is published by Appvora Technologies.",
  sections: [
    {
      id: "information-we-collect",
      title: "Information we collect",
      blocks: [
        { type: "p", text: "We collect only what we need to run the marketplace:" },
        {
          type: "list",
          items: [
            "Account details: your name and email address. If you sign in with Google, we receive your name, email address and profile photo from your Google account. If you sign up with email, your password is handled by Firebase Authentication and is never visible to us.",
            "Profile details you add, such as a phone number or a photo.",
            "Location: your device’s location (latitude and longitude) and city, when you allow location access or set a location yourself. It is used to show nearby listings and distances, and the location you set is saved with your listings.",
            "Listings: the photos, title, description, price, category and condition you publish.",
            "Messages: your chats with other users, including any photos a seller shares.",
            "Notifications: a device token that lets us send you notifications, such as new listings and chat messages.",
            "Advertising data: the app shows ads through Google AdMob, which may collect device identifiers (such as your advertising ID), approximate location based on your IP address, and information about how you interact with ads.",
          ],
        },
      ],
    },
    {
      id: "how-we-use-information",
      title: "How we use your information",
      blocks: [
        {
          type: "list",
          items: [
            "To create and secure your account.",
            "To show listings near you and the distance to each one.",
            "To let buyers and sellers chat, and to notify you about new listings and messages.",
            "To keep the marketplace fair and safe, for example by limiting each account to one listing every 7 days and blocking phone numbers in chat.",
            "To show ads that keep the app free.",
            "To answer your support requests.",
          ],
        },
        { type: "p", text: "We do not sell your personal data." },
      ],
    },
    {
      id: "what-others-see",
      title: "What other users can see",
      blocks: [
        {
          type: "p",
          text: "Other users can see the listings you publish, including their photos, details, your seller name and the area they’re listed in. Messages are visible only to the people in that chat.",
        },
      ],
    },
    {
      id: "service-providers",
      title: "Service providers",
      blocks: [
        { type: "p", text: "We use the following providers to run the app:" },
        {
          type: "list",
          items: [
            "Google Firebase: sign-in (Firebase Authentication), database (Cloud Firestore), photo storage (Cloud Storage), notifications (Firebase Cloud Messaging) and app settings (Remote Config).",
            "Google Sign-In: if you choose to sign in with your Google account.",
            "Google AdMob: to show ads. Where the law requires it, the app asks for your consent before showing personalised ads.",
          ],
        },
        {
          type: "p",
          text: "These providers handle data under their own terms, including {googlePrivacy}.",
        },
      ],
    },
    {
      id: "data-retention",
      title: "How long we keep data",
      blocks: [
        {
          type: "list",
          items: [
            "Photos shared in chat are deleted automatically after 7 days.",
            "Listings marked as sold are deleted 7 days later, together with their photos, chats and wishlist entries.",
            "The rest of your account data is kept until you delete your account.",
          ],
        },
      ],
    },
    {
      id: "delete-account",
      title: "Deleting your account and data",
      blocks: [
        {
          type: "p",
          text: "You can delete your account at any time in the app: open Profile → Edit Profile → Delete Account. All data associated with your account, including your listings, chats and profile, is permanently deleted.",
        },
        {
          type: "p",
          text: "If you can’t use the app, email {email} from the address linked to your account with the subject “Delete my account”, and we’ll delete your account and data for you.",
        },
      ],
    },
    {
      id: "your-choices",
      title: "Your choices",
      blocks: [
        {
          type: "list",
          items: [
            "Location: you can turn off location access in your phone’s settings and set your location yourself instead.",
            "Notifications: you can turn notifications off in your phone’s settings at any time.",
            "Ads: you can reset or delete your advertising ID in your Android settings.",
          ],
        },
      ],
    },
    {
      id: "security",
      title: "Security",
      blocks: [
        {
          type: "p",
          text: "Data is encrypted in transit between the app and our servers. No method of storing or sending data is completely secure, but we work to protect your information and keep the data we hold to a minimum.",
        },
      ],
    },
    {
      id: "children",
      title: "Children",
      blocks: [
        {
          type: "p",
          text: "You must be 13 or older to create a KitabMandi account. We do not knowingly collect personal information from children under 13.",
        },
      ],
    },
    {
      id: "changes",
      title: "Changes to this policy",
      blocks: [
        {
          type: "p",
          text: "We may update this policy from time to time. We’ll post the new version on this page, update the date above, and tell you about significant changes in the app or by email.",
        },
      ],
    },
    {
      id: "contact",
      title: "Contact us",
      blocks: [{ type: "p", text: "Questions about your privacy? Email us at {email}." }],
    },
  ],
};

export const termsOfUse: LegalDocument = {
  title: "Terms of Use",
  description: "The rules for using KitabMandi to buy, sell and chat with other students.",
  intro:
    "These terms govern your use of the KitabMandi app. By creating an account or using KitabMandi, you agree to them.",
  sections: [
    {
      id: "user-agreement",
      title: "User agreement",
      blocks: [
        {
          type: "p",
          text: "By using KitabMandi you agree to use the platform responsibly and in good faith. You must be 13 years or older to create an account. You are responsible for all activity under your account. KitabMandi may suspend or terminate accounts that break these terms.",
        },
      ],
    },
    {
      id: "buying-and-selling",
      title: "Buying and selling",
      blocks: [
        {
          type: "p",
          text: "KitabMandi is a peer-to-peer marketplace that connects buyers and sellers. We are not responsible for the accuracy of listings, the quality of items or the outcome of any transaction.",
        },
        {
          type: "list",
          items: [
            "Do not list illegal, counterfeit or misleading items.",
            "Each account can publish one listing every 7 days.",
            "KitabMandi does not process payments. All transactions are directly between users.",
          ],
        },
      ],
    },
    {
      id: "chat-and-communication",
      title: "Chat and communication",
      blocks: [
        {
          type: "p",
          text: "The in-app chat is only for discussing listings and arranging hand-overs. Abusive language, harassment, spam and sharing personal financial information are not allowed.",
        },
        {
          type: "p",
          text: "To protect users, phone numbers can’t be shared in chat, and only sellers can send photos (up to 3 per chat, deleted after 7 days). KitabMandi may review conversations reported to us to keep the community safe.",
        },
      ],
    },
    {
      id: "privacy",
      title: "Privacy",
      blocks: [
        {
          type: "p",
          text: "Our {privacy} explains what information we collect, how we use it and how to delete your account. We do not sell your personal data.",
        },
      ],
    },
    {
      id: "account-security",
      title: "Account security",
      blocks: [
        {
          type: "p",
          text: "You are responsible for keeping your login details confidential. Never share your password with anyone, and report suspicious activity to us right away. KitabMandi will never ask for your password in chat or by email.",
        },
      ],
    },
    {
      id: "ads",
      title: "Ads",
      blocks: [{ type: "p", text: "KitabMandi is free to use and shows ads provided by Google AdMob." }],
    },
    {
      id: "changes",
      title: "Changes to these terms",
      blocks: [
        {
          type: "p",
          text: "We may revise these terms from time to time. Material changes will be announced through an in-app notification or sent to your registered email. If you keep using KitabMandi after changes are published, you accept the updated terms.",
        },
      ],
    },
    {
      id: "contact",
      title: "Contact",
      blocks: [{ type: "p", text: "Questions about these terms? Email us at {email}." }],
    },
  ],
};
