import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';

@Controller('mock-payments')
export class MockPaymentController {
  @Get('checkout')
  mockPaymentCheckout(
    @Query('token') token: string,
    @Query('orderId') orderId: string,
    @Res() res: Response,
  ) {
    if (!token || !orderId) {
      return res.status(400).send('Missing token or orderId');
    }

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mock Payment Gateway</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            padding: 40px;
            max-width: 500px;
            width: 100%;
        }
        h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 28px;
        }
        .subtitle {
            color: #666;
            margin-bottom: 30px;
            font-size: 14px;
        }
        .order-info {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
        }
        .order-info div {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            font-size: 14px;
        }
        .order-info div:last-child {
            margin-bottom: 0;
        }
        .label {
            color: #666;
            font-weight: 500;
        }
        .value {
            color: #333;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            word-break: break-all;
        }
        .buttons {
            display: flex;
            gap: 15px;
        }
        button {
            flex: 1;
            padding: 16px 24px;
            font-size: 16px;
            font-weight: 600;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.3s ease;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .btn-success {
            background: #10b981;
            color: white;
        }
        .btn-success:hover {
            background: #059669;
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(16, 185, 129, 0.3);
        }
        .btn-failure {
            background: #ef4444;
            color: white;
        }
        .btn-failure:hover {
            background: #dc2626;
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(239, 68, 68, 0.3);
        }
        button:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none !important;
        }
        .result {
            margin-top: 20px;
            padding: 15px;
            border-radius: 8px;
            display: none;
        }
        .result.success {
            background: #d1fae5;
            color: #065f46;
            border: 1px solid #10b981;
        }
        .result.error {
            background: #fee2e2;
            color: #991b1b;
            border: 1px solid #ef4444;
        }
        .result.show {
            display: block;
        }
        .result-content {
            white-space: pre-wrap;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            margin-top: 10px;
        }
        .badge {
            display: inline-block;
            background: #667eea;
            color: white;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🎰 Mock Payment Gateway</h1>
        <p class="subtitle"><span class="badge">Test Mode</span> This is a simulated payment for testing purposes</p>
        
        <div class="order-info">
            <div>
                <span class="label">Order ID:</span>
                <span class="value">${orderId}</span>
            </div>
            <div>
                <span class="label">Payment Token:</span>
                <span class="value">${token}</span>
            </div>
        </div>

        <div class="buttons">
            <button class="btn-success" onclick="processPayment('success')">
                ✓ Simulate Success
            </button>
            <button class="btn-failure" onclick="processPayment('failure')">
                ✗ Simulate Failure
            </button>
        </div>

        <div id="result" class="result">
            <strong id="result-title"></strong>
            <pre id="result-content" class="result-content"></pre>
        </div>
    </div>

    <script>
        async function processPayment(status) {
            const buttons = document.querySelectorAll('button');
            buttons.forEach(btn => btn.disabled = true);

            const resultDiv = document.getElementById('result');
            const resultTitle = document.getElementById('result-title');
            const resultContent = document.getElementById('result-content');

            try {
                const response = await fetch('/api/purchase/mock-confirm', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        orderId: '${orderId}',
                        token: '${token}',
                        status: status
                    })
                });

                const data = await response.json();

                if (response.ok) {
                    resultDiv.className = 'result success show';
                    resultTitle.textContent = status === 'success' ? '✓ Payment Successful!' : '✗ Payment Failed';
                    resultContent.textContent = JSON.stringify(data, null, 2);
                } else {
                    throw new Error(data.message || 'Payment processing failed');
                }
            } catch (error) {
                resultDiv.className = 'result error show';
                resultTitle.textContent = '⚠ Error';
                resultContent.textContent = error.message;
            }

            buttons.forEach(btn => btn.disabled = false);
        }
    </script>
</body>
</html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }
}
