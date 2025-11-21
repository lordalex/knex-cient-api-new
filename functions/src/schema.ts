import { 
  GraphQLObjectType, 
  GraphQLSchema, 
  GraphQLInt, 
  GraphQLString, 
  GraphQLList, 
  GraphQLNonNull, 
  GraphQLBoolean, 
  GraphQLInputObjectType 
} from 'graphql';

// Define the VehicleModelType and VehicleMakeType later to avoid circular dependencies
let VehicleModelType: GraphQLObjectType;
let VehicleMakeType: GraphQLObjectType;

const ApiKeyType = new GraphQLObjectType({
  name: 'ApiKey',
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLInt) },
    apiKey: { type: new GraphQLNonNull(GraphQLString) },
    status: { type: new GraphQLNonNull(GraphQLString) },
    modified: { type: new GraphQLNonNull(GraphQLString) },
    created: { type: new GraphQLNonNull(GraphQLString) },
  }),
});

const EmailSettingType = new GraphQLObjectType({
  name: 'EmailSetting',
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLInt) },
    subject: { type: new GraphQLNonNull(GraphQLString) },
    message: { type: new GraphQLNonNull(GraphQLString) },
    modified: { type: new GraphQLNonNull(GraphQLString) },
    created: { type: new GraphQLNonNull(GraphQLString) },
  }),
});

const VehicleColorType = new GraphQLObjectType({
  name: 'VehicleColor',
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLInt) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    modelId: { type: new GraphQLNonNull(GraphQLInt) },
    updatedAt: { type: new GraphQLNonNull(GraphQLString) },
    created: { type: new GraphQLNonNull(GraphQLString) },
    model: { type: VehicleModelType },
  }),
});

VehicleMakeType = new GraphQLObjectType({
  name: 'VehicleMake',
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLInt) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    updatedAt: { type: new GraphQLNonNull(GraphQLString) },
    created: { type: new GraphQLNonNull(GraphQLString) },
    models: { type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(VehicleModelType))) },
  }),
});

VehicleModelType = new GraphQLObjectType({
  name: 'VehicleModel',
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLInt) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    makeId: { type: new GraphQLNonNull(GraphQLInt) },
    updatedAt: { type: new GraphQLNonNull(GraphQLString) },
    created: { type: new GraphQLNonNull(GraphQLString) },
    make: { type: VehicleMakeType },
    colors: { type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(VehicleColorType))) },
  }),
});

const QueryType = new GraphQLObjectType({
  name: 'Query',
  fields: {
    apiKey: {
      type: ApiKeyType,
      args: { id: { type: new GraphQLNonNull(GraphQLInt) } },
    },
    apiKeys: { type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(ApiKeyType))) },
    emailSetting: {
      type: EmailSettingType,
      args: { id: { type: new GraphQLNonNull(GraphQLInt) } },
    },
    emailSettings: { type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(EmailSettingType))) },
    vehicleColor: {
      type: VehicleColorType,
      args: { id: { type: new GraphQLNonNull(GraphQLInt) } },
    },
    vehicleColors: { type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(VehicleColorType))) },
    vehicleMake: {
      type: VehicleMakeType,
      args: { id: { type: new GraphQLNonNull(GraphQLInt) } },
    },
    vehicleMakes: { type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(VehicleMakeType))) },
    vehicleModel: {
      type: VehicleModelType,
      args: { id: { type: new GraphQLNonNull(GraphQLInt) } },
    },
    vehicleModels: { type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(VehicleModelType))) },
  },
});

const ApiKeyInputType = new GraphQLInputObjectType({
  name: 'ApiKeyInput',
  fields: {
    apiKey: { type: new GraphQLNonNull(GraphQLString) },
    status: { type: new GraphQLNonNull(GraphQLString) },
  },
});

const EmailSettingInputType = new GraphQLInputObjectType({
  name: 'EmailSettingInput',
  fields: {
    subject: { type: new GraphQLNonNull(GraphQLString) },
    message: { type: new GraphQLNonNull(GraphQLString) },
  },
});

const VehicleColorInputType = new GraphQLInputObjectType({
  name: 'VehicleColorInput',
  fields: {
    name: { type: new GraphQLNonNull(GraphQLString) },
    modelId: { type: new GraphQLNonNull(GraphQLInt) },
  },
});

const VehicleMakeInputType = new GraphQLInputObjectType({
  name: 'VehicleMakeInput',
  fields: {
    name: { type: new GraphQLNonNull(GraphQLString) },
  },
});

const VehicleModelInputType = new GraphQLInputObjectType({
  name: 'VehicleModelInput',
  fields: {
    name: { type: new GraphQLNonNull(GraphQLString) },
    makeId: { type: new GraphQLNonNull(GraphQLInt) },
  },
});

const MutationType = new GraphQLObjectType({
  name: 'Mutation',
  fields: {
    createApiKey: {
      type: new GraphQLNonNull(ApiKeyType),
      args: { input: { type: new GraphQLNonNull(ApiKeyInputType) } },
    },
    updateApiKey: {
      type: new GraphQLNonNull(ApiKeyType),
      args: {
        id: { type: new GraphQLNonNull(GraphQLInt) },
        input: { type: new GraphQLNonNull(ApiKeyInputType) },
      },
    },
    deleteApiKey: {
      type: new GraphQLNonNull(GraphQLBoolean),
      args: { id: { type: new GraphQLNonNull(GraphQLInt) } },
    },
    // Similar mutation fields for EmailSetting, VehicleColor, VehicleMake, and VehicleModel
  },
});

export const schema = new GraphQLSchema({
  query: QueryType,
  mutation: MutationType,
});
