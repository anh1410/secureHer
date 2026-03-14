import { useState } from "react";
import axios from "axios";

function Register({ setUser }) {
    const [name, setName] = useState("");
    const [contact, setContact] = useState("");
    const [keyword, setKeyword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();
        setError("");

        const cleanName = name.trim();
        const cleanContact = contact.trim();
        const cleanKeyword = keyword.trim();

        if (!cleanName || !cleanContact || !cleanKeyword) {
            setError("Please fill name, contact, and keyword.");
            return;
        }

        setSubmitting(true);
        try {
            const response = await axios.post("/api/auth/register", {
                name: cleanName,
                contacts: cleanContact,
                keywords: cleanKeyword
            });

            localStorage.setItem("user", JSON.stringify(response.data));
            setUser(response.data);
        } catch (err) {
            const message = err?.response?.data?.error || "Registration failed";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen animated-bg flex items-center justify-center p-4">
            <form onSubmit={handleRegister} className="w-full max-w-md rounded-xl bg-white/80 p-6 shadow-md border border-white/60">
                <h1 className="text-xl font-bold mb-1">SecureHer Registration</h1>
                <p className="text-sm text-gray-600 mb-4">Save one emergency contact and one trigger keyword.</p>

                <div className="space-y-3">
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        placeholder="Name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                    />
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        placeholder="Emergency contact (E.164, e.g. +9198XXXXXXXX)"
                        value={contact}
                        onChange={e => setContact(e.target.value)}
                    />
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        placeholder="Keyword (e.g. help)"
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                    />
                </div>

                {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

                <button
                    type="submit"
                    disabled={submitting}
                    className="mt-4 w-full rounded-md bg-red-500 text-white py-2 font-semibold disabled:opacity-60"
                >
                    {submitting ? "Saving..." : "Register & Activate"}
                </button>
            </form>
        </div>
    );
}

export default Register;