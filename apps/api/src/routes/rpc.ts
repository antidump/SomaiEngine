import { FastifyInstance } from 'fastify';
import axios from 'axios';

export async function rpcRoutes(fastify: FastifyInstance) {
  // POST /rpc/balance - Query Somnia testnet balance
  fastify.post('/rpc/balance', async (request, reply) => {
    try {
      const { address } = request.body as { address: string };
      
      if (!address) {
        return reply.status(400).send({
          error: 'Address is required'
        });
      }

      const rpcUrl = process.env.SOMNIA_RPC_TESTNET || 'https://testnet-rpc.somnia.network';
      
      const rpcRequest = {
        jsonrpc: '2.0',
        method: 'eth_getBalance',
        params: [address, 'latest'],
        id: 1
      };

      const response = await axios.post(rpcUrl, rpcRequest, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.data.error) {
        return reply.status(400).send({
          error: 'RPC Error',
          details: response.data.error
        });
      }

      const balanceWei = response.data.result;
      const balanceEth = parseInt(balanceWei, 16) / Math.pow(10, 18);

      return {
        address,
        balance: {
          wei: balanceWei,
          eth: balanceEth.toString()
        },
        network: 'somnia-testnet'
      };
    } catch (error) {
      fastify.log.error('RPC balance error:', error);
      return;
      reply.status(500).send({
        error: 'Failed to query balance',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // POST /rpc/network - Get network information
  fastify.post('/rpc/network', async (request, reply) => {
    try {
      const rpcUrl = process.env.SOMNIA_RPC_TESTNET || 'https://testnet-rpc.somnia.network';
      
      const requests = [
        {
          jsonrpc: '2.0',
          method: 'eth_chainId',
          params: [],
          id: 1
        },
        {
          jsonrpc: '2.0',
          method: 'eth_blockNumber',
          params: [],
          id: 2
        },
        {
          jsonrpc: '2.0',
          method: 'eth_gasPrice',
          params: [],
          id: 3
        }
      ];

      const responses = await Promise.all(
        requests.map(req => axios.post(rpcUrl, req, {
          headers: { 'Content-Type': 'application/json' }
        }))
      );

      const chainId = parseInt(responses[0]?.data?.result || '0x0', 16);
      const blockNumber = parseInt(responses[1]?.data?.result || '0x0', 16);
      const gasPrice = parseInt(responses[2]?.data?.result || '0x0', 16);

      return {
        chainId,
        blockNumber,
        gasPrice: {
          wei: gasPrice.toString(),
          gwei: (gasPrice / Math.pow(10, 9)).toString()
        },
        rpcUrl
      };
    } catch (error) {
      fastify.log.error('RPC network error:', error);
      return;
      reply.status(500).send({
        error: 'Failed to query network info',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
}
