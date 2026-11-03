const { app } = require('@azure/functions');
const { ClientSecretCredential } = require('@azure/identity');
const { Client } = require('@microsoft/microsoft-graph-client');
const { TokenCredentialAuthenticationProvider } = require('@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials');
const { spListMap } = require('../utils/spListMap');
require('isomorphic-fetch');

app.http('spUserRecogCreate', {
    methods: ['POST'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        context.log('Processing request to add the SharePoint List items.');

        // 1. Initialize credentials using App Registration values
        // (If deployed with a Managed Identity, you would use DefaultAzureCredential instead)
        const credential = new ClientSecretCredential(
            process.env.SHAREPOINT_TENANT_ID,
            process.env.SHAREPOINT_CLIENT_ID,
            process.env.SHAREPOINT_CLIENT_SECRET
        );

        // 2. Initialize the Graph Client with Azure Identity authentication
        const authProvider = new TokenCredentialAuthenticationProvider(credential, {
            scopes: ['https://graph.microsoft.com/.default']
        });

        const graphClient = Client.initWithMiddleware({ authProvider });

        const siteId = process.env.SHAREPOINT_SITE_ID;
        const listId = process.env.SHAREPOINT_LIST_RECOGSUBMISSIONS_ID;

        try {
            const body = await request.json();
            const listItem = {
                fields: {
                    Title: body.Title,
                    RoleOrDept: body.RoleOrDept,
                    Body: body.Body,
                    BodyES: body.BodyES,
                    PostedBy: body.PostedBy,
                    PostedDate: body.PostedDate
                }
            };

            const result = await graphClient
                .api(`/sites/${siteId}/lists/${listId}/items`)
                .post(listItem);

            return {
                status: 201,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(result)
            };
        } catch (error) {
            context.log(`Error querying Graph API: ${error.message}`);
            return {
                status: 500,
                body: `Internal Server Error: ${error.message}`
            };
        }
    }
});