import { Helmet } from "react-helmet-async";
import GetInTouch from "@/components/screens/Home/GetInTouch";
import Footer from "@/components/screens/Home/Footer";

/** /contact: the same enquiry form as the home page, on its own page. */
const Contact = () => (
  <div className="min-h-screen bg-gray-50">
    <Helmet>
      <title>Contact us | BIG GIFT</title>
      <meta
        name="description"
        content="Talk to the BIG GIFT team about corporate gifting, bulk orders and branded merchandise."
      />
    </Helmet>
    <GetInTouch />
    <Footer />
  </div>
);

export default Contact;
