import React, { useState, useEffect } from 'react';
import { api } from '../api';

const themes = [
    {
        id: 'midnight',
        name: 'Midnight Slate',
        price: 0,
        description: 'The standard professional experience.',
        color: '#6366f1',
        preview: ['#0f172a', '#1e293b', '#6366f1']
    },
    {
        id: 'emerald',
        name: 'Emerald City',
        price: 49,
        description: 'A soothing green palette for focus.',
        color: '#10b981',
        premium: true,
        preview: ['#064e3b', '#065f46', '#10b981']
    },
    {
        id: 'cyber',
        name: 'Cyber Neon',
        price: 99,
        description: 'Vibrant colors for a high-energy workflow.',
        color: '#00f3ff',
        premium: true,
        preview: ['#050505', '#12002b', '#00f3ff']
    }
];

const ThemeStore = ({ user, currentTheme, onThemeSelect }) => {
    const [purchasedThemes, setPurchasedThemes] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user) {
            fetchPurchases();
        }
    }, [user]);

    const fetchPurchases = async () => {
        try {
            const res = await api.getUserPurchases(user.email);
            setPurchasedThemes(res.themes || []);
        } catch (error) {
            console.error("Failed to fetch purchases:", error);
        }
    };

    const handleBuy = async (theme) => {
        setLoading(true);
        try {
            const orderRes = await api.createOrder({
                email: user.email,
                itemId: theme.id,
                amount: theme.price * 100
            });

            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
                amount: orderRes.amount,
                currency: orderRes.currency,
                name: "AuraTask Premium",
                description: `Unlock ${theme.name} Experience`,
                order_id: orderRes.id,
                handler: async function (response) {
                    try {
                        await api.verifyPayment({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        });
                        alert("Experience Unlocked Successfully!");
                        await fetchPurchases();
                        if (onThemeSelect) onThemeSelect(theme.id);
                    } catch (err) {
                        alert("Payment verification failed.");
                    }
                },
                prefill: {
                    name: user.name,
                    email: user.email,
                },
                theme: {
                    color: theme.color
                }
            };

            const rzp = new window.Razorpay(options);
            rzp.open();

        } catch (error) {
            console.error(error);
            alert("Error initiating purchase");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
            {themes.map(theme => {
                const isOwned = !theme.premium || purchasedThemes.includes(theme.id);
                const isActive = currentTheme === theme.id;
                
                return (
                    <div key={theme.id} className="glass-card animate-slide-up" style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                        border: isActive ? `2px solid ${theme.color}` : '1px solid var(--border)',
                        padding: '1.25rem'
                    }}>
                        {/* Theme Preview Box */}
                        <div style={{ 
                            height: '100px', 
                            borderRadius: 'var(--radius-md)', 
                            background: theme.preview[0],
                            display: 'flex',
                            padding: '10px',
                            gap: '10px',
                            overflow: 'hidden',
                            position: 'relative'
                        }}>
                            <div style={{ width: '40px', background: theme.preview[1], borderRadius: '4px' }}></div>
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ height: '12px', width: '60%', background: theme.preview[2], borderRadius: '2px', opacity: 0.8 }}></div>
                                <div style={{ height: '12px', width: '80%', background: 'rgba(255,255,255,0.1)', borderRadius: '2px' }}></div>
                                <div style={{ height: '12px', width: '40%', background: 'rgba(255,255,255,0.1)', borderRadius: '2px' }}></div>
                            </div>
                            {theme.premium && !isOwned && (
                                <div style={{ 
                                    position: 'absolute', 
                                    top: '10px', 
                                    right: '10px', 
                                    background: 'rgba(0,0,0,0.5)', 
                                    padding: '4px 8px', 
                                    borderRadius: '4px',
                                    fontSize: '0.7rem',
                                    fontWeight: '700',
                                    color: '#fbbf24',
                                    backdropFilter: 'blur(4px)'
                                }}>
                                    PREMIUM
                                </div>
                            )}
                        </div>

                        <div>
                            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{theme.name}</h3>
                            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>{theme.description}</p>
                        </div>
                        
                        <div style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                            {isOwned ? (
                                <button 
                                    onClick={() => onThemeSelect && onThemeSelect(theme.id)}
                                    disabled={isActive}
                                    className={`btn ${isActive ? 'btn-secondary' : 'btn-primary'}`}
                                    style={{ 
                                        width: '100%', 
                                        background: isActive ? 'transparent' : theme.color,
                                        borderColor: theme.color,
                                        cursor: isActive ? 'default' : 'pointer'
                                    }}
                                >
                                    {isActive ? 'Current Experience' : 'Apply Experience'}
                                </button>
                            ) : (
                                <button 
                                    onClick={() => handleBuy(theme)}
                                    disabled={loading}
                                    className="btn btn-primary"
                                    style={{ 
                                        width: '100%', 
                                        background: `linear-gradient(135deg, ${theme.color}, #a78bfa)`,
                                        border: 'none'
                                    }}
                                >
                                    {loading ? 'Processing...' : `Unlock for ₹${theme.price}`}
                                </button>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default ThemeStore;
