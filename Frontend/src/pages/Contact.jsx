import { useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import API from "../services/api";

const contactOptions = [
  {
    title: "General Support",
    value: "support@rmsportal.com",
    note: "For account help, login issues, and platform questions.",
  },
  {
    title: "Recruiter Assistance",
    value: "recruiters@rmsportal.com",
    note: "For posting jobs, managing applicants, and hiring workflow support.",
  },
  {
    title: "Call Us",
    value: "+1 (800) 555-0199",
    note: "Monday to Friday, 9:00 AM to 6:00 PM.",
  },
];

const Contact = () => {
  const formRef = useRef(null);
  const [form, setForm] = useState({
    from_name: "",
    from_email: "",
    phone: "",
    subject: "",
    message: "",
    category: "General Support",
  });
  const [loading, setLoading] = useState(false);
  const [ticket, setTicket] = useState(null);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const submitMessage = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post("/contact", {
        name: form.from_name,
        email: form.from_email,
        phone: form.phone,
        subject: form.subject,
        message: form.message,
        category: form.category,
      });
      setTicket(res.data?.ticket || null);

      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
      if (serviceId && templateId && publicKey) {
        try {
          await emailjs.sendForm(serviceId, templateId, formRef.current, publicKey);
        } catch {
          // message is already stored in MongoDB
        }
      }
      setForm({
        from_name: "",
        from_email: "",
        phone: "",
        subject: "",
        message: "",
        category: "General Support",
      });
    } catch (err) {
      alert(err.response?.data?.message || err.text || "Failed to submit message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-10">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-4">Contact Us</h1>
        <p className="text-center text-gray-600 max-w-3xl mx-auto mb-10">
          Need help with applications, recruiter workflows, or account access?
          Reach out to our team and we will get back to you as soon as possible.
        </p>
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {contactOptions.map((item) => (
            <div key={item.title} className="bg-white p-6 rounded-xl shadow">
              <h2 className="text-xl font-bold mb-2">{item.title}</h2>
              <p className="text-blue-600 font-medium mb-2">{item.value}</p>
              <p className="text-gray-600 text-sm">{item.note}</p>
            </div>
          ))}
        </div>

        <div className="bg-white p-6 rounded-xl shadow">
          <h2 className="text-2xl font-bold mb-4">Send a Message</h2>
          <p className="text-gray-600 mb-4 text-sm">
            Your message is saved in our database. Email delivery is optional if configured.
          </p>
          <form
            ref={formRef}
            onSubmit={submitMessage}
            className="grid md:grid-cols-2 gap-4"
          >
            <input
              type="text"
              placeholder="Your name"
              name="from_name"
              value={form.from_name}
              onChange={handleChange}
              className="border rounded px-4 py-3"
              required
            />
            <input
              type="email"
              placeholder="you@example.com"
              name="from_email"
              value={form.from_email}
              onChange={handleChange}
              className="border rounded px-4 py-3"
              required
            />
            <input
              type="tel"
              placeholder="Phone number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="border rounded px-4 py-3 md:col-span-2"
              required
            />
            <input
              type="text"
              placeholder="How can we help?"
              name="subject"
              value={form.subject}
              onChange={handleChange}
              className="border rounded px-4 py-3 md:col-span-2"
              required
            />
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="border rounded px-4 py-3 md:col-span-2"
            >
              {contactOptions.map((item) => (
                <option key={item.title} value={item.title}>
                  {item.title}
                </option>
              ))}
            </select>
            <textarea
              rows="5"
              placeholder="Write your message..."
              name="message"
              value={form.message}
              onChange={handleChange}
              className="border rounded px-4 py-3 md:col-span-2"
              required
            />
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="bg-blue-600 text-white px-6 py-3 rounded"
              >
                {loading ? "Sending..." : "Send Message"}
              </button>
            </div>
          </form>

          {ticket && (
            <div className="mt-4 bg-green-50 border border-green-200 p-4 rounded text-sm">
              Message saved to database. Ticket ID: {ticket.id}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
