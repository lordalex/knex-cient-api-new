"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schema = void 0;
const graphql_1 = require("graphql");
// Define the VehicleModelType and VehicleMakeType later to avoid circular dependencies
let VehicleModelType;
let VehicleMakeType;
const ApiKeyType = new graphql_1.GraphQLObjectType({
    name: 'ApiKey',
    fields: () => ({
        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
        apiKey: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        status: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        modified: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        created: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
    }),
});
const EmailSettingType = new graphql_1.GraphQLObjectType({
    name: 'EmailSetting',
    fields: () => ({
        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
        subject: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        message: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        modified: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        created: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
    }),
});
const VehicleColorType = new graphql_1.GraphQLObjectType({
    name: 'VehicleColor',
    fields: () => ({
        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        modelId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
        updatedAt: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        created: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        model: { type: VehicleModelType },
    }),
});
VehicleMakeType = new graphql_1.GraphQLObjectType({
    name: 'VehicleMake',
    fields: () => ({
        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        updatedAt: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        created: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        models: { type: new graphql_1.GraphQLNonNull(new graphql_1.GraphQLList(new graphql_1.GraphQLNonNull(VehicleModelType))) },
    }),
});
VehicleModelType = new graphql_1.GraphQLObjectType({
    name: 'VehicleModel',
    fields: () => ({
        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        makeId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
        updatedAt: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        created: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        make: { type: VehicleMakeType },
        colors: { type: new graphql_1.GraphQLNonNull(new graphql_1.GraphQLList(new graphql_1.GraphQLNonNull(VehicleColorType))) },
    }),
});
const QueryType = new graphql_1.GraphQLObjectType({
    name: 'Query',
    fields: {
        apiKey: {
            type: ApiKeyType,
            args: { id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) } },
        },
        apiKeys: { type: new graphql_1.GraphQLNonNull(new graphql_1.GraphQLList(new graphql_1.GraphQLNonNull(ApiKeyType))) },
        emailSetting: {
            type: EmailSettingType,
            args: { id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) } },
        },
        emailSettings: { type: new graphql_1.GraphQLNonNull(new graphql_1.GraphQLList(new graphql_1.GraphQLNonNull(EmailSettingType))) },
        vehicleColor: {
            type: VehicleColorType,
            args: { id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) } },
        },
        vehicleColors: { type: new graphql_1.GraphQLNonNull(new graphql_1.GraphQLList(new graphql_1.GraphQLNonNull(VehicleColorType))) },
        vehicleMake: {
            type: VehicleMakeType,
            args: { id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) } },
        },
        vehicleMakes: { type: new graphql_1.GraphQLNonNull(new graphql_1.GraphQLList(new graphql_1.GraphQLNonNull(VehicleMakeType))) },
        vehicleModel: {
            type: VehicleModelType,
            args: { id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) } },
        },
        vehicleModels: { type: new graphql_1.GraphQLNonNull(new graphql_1.GraphQLList(new graphql_1.GraphQLNonNull(VehicleModelType))) },
    },
});
const ApiKeyInputType = new graphql_1.GraphQLInputObjectType({
    name: 'ApiKeyInput',
    fields: {
        apiKey: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        status: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
    },
});
const EmailSettingInputType = new graphql_1.GraphQLInputObjectType({
    name: 'EmailSettingInput',
    fields: {
        subject: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        message: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
    },
});
const VehicleColorInputType = new graphql_1.GraphQLInputObjectType({
    name: 'VehicleColorInput',
    fields: {
        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        modelId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
    },
});
const VehicleMakeInputType = new graphql_1.GraphQLInputObjectType({
    name: 'VehicleMakeInput',
    fields: {
        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
    },
});
const VehicleModelInputType = new graphql_1.GraphQLInputObjectType({
    name: 'VehicleModelInput',
    fields: {
        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        makeId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
    },
});
const MutationType = new graphql_1.GraphQLObjectType({
    name: 'Mutation',
    fields: {
        createApiKey: {
            type: new graphql_1.GraphQLNonNull(ApiKeyType),
            args: { input: { type: new graphql_1.GraphQLNonNull(ApiKeyInputType) } },
        },
        updateApiKey: {
            type: new graphql_1.GraphQLNonNull(ApiKeyType),
            args: {
                id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
                input: { type: new graphql_1.GraphQLNonNull(ApiKeyInputType) },
            },
        },
        deleteApiKey: {
            type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLBoolean),
            args: { id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) } },
        },
        // Similar mutation fields for EmailSetting, VehicleColor, VehicleMake, and VehicleModel
    },
});
exports.schema = new graphql_1.GraphQLSchema({
    query: QueryType,
    mutation: MutationType,
});
