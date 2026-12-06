/**
 * Policy page TEMPLATES. Review every clause (especially refund percentages,
 * timelines and the jurisdiction) with your own terms before relying on them.
 */
export type Policy = {
  slug: string;
  title: string;
  intro: string;
  sections: { h: string; p: string[] }[];
};

export const policies: Policy[] = [
  {
    slug: "terms",
    title: "Terms of Service",
    intro:
      "These terms apply to every trip, experience and product booked through KashmirVale. By making a booking or a payment you agree to them.",
    sections: [
      {
        h: "Bookings",
        p: [
          "A booking is confirmed only after we receive the advance payment and send you a written confirmation by email or WhatsApp.",
          "Prices are per person unless stated otherwise and are subject to availability at the time of confirmation. Taxes (such as GST and TCS on international trips) are added as applicable.",
        ],
      },
      {
        h: "Payments",
        p: [
          "We accept UPI, debit/credit cards and PayPal. Group and multi-day trips require an advance to hold your seats; the balance is due before the trip starts as stated in your confirmation.",
          "Never share card details over chat or phone — pay only through the website checkout or a payment link sent by our team.",
        ],
      },
      {
        h: "Itineraries & changes",
        p: [
          "Itineraries are a plan, not a guarantee. Weather, road closures, permits, flight changes or safety advisories may require us to change the order of the day, swap a sightseeing point or replace a hotel with one of a similar standard.",
          "Costs arising from events outside our control (landslides, snow, strikes, curfews, flight cancellations) are borne by the traveller.",
        ],
      },
      {
        h: "Your responsibilities",
        p: [
          "Carry valid government photo ID for every traveller, and a passport with the required visa for international trips.",
          "Follow the instructions of your trip captain, driver and local authorities, and respect local customs and the environment.",
          "Tell us about medical conditions that may affect high-altitude or adventure activities before you book.",
        ],
      },
      {
        h: "Liability",
        p: [
          "We act as a coordinator between you and independent hotels, transport operators and activity providers. We choose them carefully but are not liable for their acts or omissions, or for loss, injury or delay caused by them.",
          "We recommend travel insurance for every trip and require it for international and adventure trips.",
        ],
      },
      {
        h: "Governing law",
        p: [
          "These terms are governed by the laws of India. Disputes are subject to the jurisdiction of the courts of Srinagar, Jammu & Kashmir.",
        ],
      },
    ],
  },
  {
    slug: "cancellation-refund",
    title: "Cancellation & Refund Policy",
    intro: "Plans change — here is exactly what happens if you need to cancel or change a booking.",
    sections: [
      {
        h: "Cancellation by you",
        p: [
          "30 days or more before departure: full refund minus a 10% processing fee.",
          "15–29 days before departure: 50% refund.",
          "7–14 days before departure: 25% refund.",
          "Less than 7 days before departure, or no-show: no refund.",
          "Non-refundable components (flights, train tickets, permits, helicopter tickets and peak-season hotel deposits) are refunded only if the supplier refunds us.",
        ],
      },
      {
        h: "Changing your dates",
        p: [
          "You can move your booking to another date once, free of charge, if you tell us at least 15 days before departure. Any difference in price applies.",
        ],
      },
      {
        h: "Cancellation by us",
        p: [
          "If we cancel a trip for reasons within our control, you get a full refund or a free transfer to another date.",
          "If a trip is cancelled or cut short because of weather, natural events, government orders or safety reasons, we refund the unused services we can recover from suppliers, or offer a credit for a future trip.",
        ],
      },
      {
        h: "Experiences & activities",
        p: [
          "Day activities cancelled 48 hours or more in advance are fully refunded. Later cancellations are not refundable.",
        ],
      },
      {
        h: "How refunds are paid",
        p: ["Approved refunds are sent to the original payment method within 7–10 working days."],
      },
    ],
  },
  {
    slug: "shipping-returns",
    title: "Shipping & Returns (Shop)",
    intro: "How we pack, ship and handle returns for products bought in the KashmirVale shop.",
    sections: [
      {
        h: "Shipping",
        p: [
          "We ship across India. Orders are packed and dispatched within 2–4 working days, and delivery usually takes 3–7 working days depending on your location.",
          "Shipping charges, if any, are shown at checkout before you pay. You will receive a tracking link once your order ships.",
          "Travelling to Kashmir? You can collect your order, gift-packed, at your hotel or houseboat instead.",
        ],
      },
      {
        h: "Returns",
        p: [
          "Unused items in their original packaging can be returned within 7 days of delivery. Contact us with your order number and a photo of the item.",
          "For hygiene and freshness reasons, saffron and other food items cannot be returned once opened.",
          "Handmade products may have small variations in colour, weave or carving — these are part of the craft, not defects.",
        ],
      },
      {
        h: "Damaged or wrong items",
        p: [
          "If an item arrives damaged or is not what you ordered, tell us within 48 hours of delivery with photos and we will replace it or refund you in full, including shipping.",
        ],
      },
      {
        h: "Refunds",
        p: [
          "Once we receive and check a returned item, the refund is sent to the original payment method within 7–10 working days.",
        ],
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    intro:
      "We collect only what we need to plan your trip and run this website, and we never sell your data.",
    sections: [
      {
        h: "What we collect",
        p: [
          "Details you give us: name, phone number, email, travel dates, destinations, traveller details and messages.",
          "Account data if you sign in, order and booking history, and basic usage data (pages visited, device type) to keep the site working and improve it.",
        ],
      },
      {
        h: "How we use it",
        p: [
          "To answer enquiries, plan and confirm trips, process payments, send booking updates on WhatsApp or email, and improve our services.",
          "If you use the AI trip planner, your inputs are sent to our AI provider only to generate your itinerary.",
        ],
      },
      {
        h: "Sharing",
        p: [
          "We share the minimum necessary details with the hotels, transport and activity providers that deliver your trip, and with payment processors to take payments. We never sell personal data.",
        ],
      },
      {
        h: "Your choices",
        p: [
          "You can ask us to see, correct or delete your personal data, or stop marketing messages at any time, by contacting us.",
        ],
      },
      {
        h: "Security",
        p: [
          "Payments are handled by secure payment providers; we do not store card numbers. Access to booking data is restricted to our team.",
        ],
      },
    ],
  },
];

export const getPolicy = (slug: string) => policies.find((p) => p.slug === slug);
