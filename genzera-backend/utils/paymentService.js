// utils/paymentService.js
const axios = require('axios');

class PaystackService {
    constructor() {
        this.secretKey = process.env.PAYSTACK_SECRET_KEY;
        this.publicKey = process.env.PAYSTACK_PUBLIC_KEY;
        this.baseURL = 'https://api.paystack.co';
        
        this.axiosInstance = axios.create({
            baseURL: this.baseURL,
            headers: {
                'Authorization': `Bearer ${this.secretKey}`,
                'Content-Type': 'application/json'
            }
        });
    }

    // Initialize transaction
    async initializeTransaction(email, amount, reference, metadata = {}) {
        try {
            const response = await this.axiosInstance.post('/transaction/initialize', {
                email,
                amount: amount * 100, // Convert to kobo
                reference,
                metadata,
                callback_url: `${process.env.CLIENT_URL}/payment-verify`
            });

            return {
                success: true,
                data: response.data.data
            };
        } catch (error) {
            console.error('Paystack initialization error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.message || 'Payment initialization failed'
            };
        }
    }

    // Verify transaction
    async verifyTransaction(reference) {
        try {
            const response = await this.axiosInstance.get(`/transaction/verify/${reference}`);
            const { data } = response.data;

            return {
                success: true,
                data: {
                    status: data.status,
                    reference: data.reference,
                    amount: data.amount / 100, // Convert back to main currency
                    currency: data.currency,
                    channel: data.channel,
                    paidAt: data.paid_at,
                    metadata: data.metadata
                }
            };
        } catch (error) {
            console.error('Paystack verification error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.message || 'Payment verification failed'
            };
        }
    }

    // Create transfer recipient (for seller payouts)
    async createTransferRecipient(accountData) {
        try {
            const response = await this.axiosInstance.post('/transferrecipient', {
                type: 'nuban',
                name: accountData.accountName,
                account_number: accountData.accountNumber,
                bank_code: accountData.bankCode,
                currency: 'NGN'
            });

            return {
                success: true,
                data: response.data.data
            };
        } catch (error) {
            console.error('Paystack recipient creation error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.message || 'Recipient creation failed'
            };
        }
    }

    // Initiate transfer to recipient
    async initiateTransfer(recipientCode, amount, reason) {
        try {
            const response = await this.axiosInstance.post('/transfer', {
                source: 'balance',
                amount: amount * 100,
                recipient: recipientCode,
                reason
            });

            return {
                success: true,
                data: response.data.data
            };
        } catch (error) {
            console.error('Paystack transfer error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.message || 'Transfer failed'
            };
        }
    }

    // Refund transaction
    async refundTransaction(transactionId, amount = null) {
        try {
            const payload = { transaction: transactionId };
            if (amount) {
                payload.amount = amount * 100;
            }

            const response = await this.axiosInstance.post('/refund', payload);

            return {
                success: true,
                data: response.data.data
            };
        } catch (error) {
            console.error('Paystack refund error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.message || 'Refund failed'
            };
        }
    }
}

module.exports = new PaystackService();