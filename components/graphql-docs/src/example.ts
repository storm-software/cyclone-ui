/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

import type {
  GraphQLField,
  GraphQLInputValue,
  GraphQLIntrospection,
  GraphQLNamedType,
  GraphQLTypeRef
} from "./graphql";

// Small builders that keep the introspection result readable.
const ref = (name: string, kind: GraphQLTypeRef["kind"] = "SCALAR"): GraphQLTypeRef => ({
  kind,
  name,
  ofType: null
});
const nonNull = (ofType: GraphQLTypeRef): GraphQLTypeRef => ({
  kind: "NON_NULL",
  name: null,
  ofType
});
const list = (ofType: GraphQLTypeRef): GraphQLTypeRef => ({
  kind: "LIST",
  name: null,
  ofType
});
const input = (
  name: string,
  type: GraphQLTypeRef,
  description?: string,
  defaultValue?: string
): GraphQLInputValue => ({
  name,
  description: description ?? null,
  type,
  defaultValue: defaultValue ?? null
});
const field = (
  name: string,
  type: GraphQLTypeRef,
  description?: string,
  options: Partial<GraphQLField> = {}
): GraphQLField => ({
  name,
  description: description ?? null,
  args: [],
  type,
  isDeprecated: false,
  deprecationReason: null,
  ...options
});
const scalar = (name: string, description?: string): GraphQLNamedType => ({
  kind: "SCALAR",
  name,
  description: description ?? null
});

const ID = ref("ID");
const STRING = ref("String");
const INT = ref("Int");
const FLOAT = ref("Float");
const CUSTOMER = ref("Customer", "OBJECT");
const ORDER = ref("Order", "OBJECT");
const ORDER_STATUS = ref("OrderStatus", "ENUM");
const NODE = ref("Node", "INTERFACE");

const ordersArgs = [
  input("status", ORDER_STATUS, "Only orders with this status."),
  input("first", INT, "The number of orders to return.", "10")
];

/** A small store schema, as the `data` of an introspection query. */
export const exampleIntrospection: GraphQLIntrospection = {
  __schema: {
    description: "The public API of the example store.",
    queryType: { name: "Query" },
    mutationType: { name: "Mutation" },
    subscriptionType: { name: "Subscription" },
    types: [
      {
        kind: "OBJECT",
        name: "Query",
        fields: [
          field("customer", CUSTOMER, "Look up a customer by its ID.", {
            args: [input("id", nonNull(ID), "The ID of the customer.")]
          }),
          field("orders", nonNull(list(nonNull(ORDER))), "List all orders.", {
            args: ordersArgs
          }),
          field(
            "search",
            nonNull(list(nonNull(ref("SearchResult", "UNION")))),
            "Search for customers and orders.",
            { args: [input("term", nonNull(STRING), "The text to search for.")] }
          ),
          field("node", NODE, "Fetch any node by ID.", {
            args: [input("id", nonNull(ID))]
          })
        ]
      },
      {
        kind: "OBJECT",
        name: "Mutation",
        fields: [
          field("createOrder", nonNull(ORDER), "Create a new order.", {
            args: [
              input(
                "input",
                nonNull(ref("CreateOrderInput", "INPUT_OBJECT")),
                "The customer and the items to order."
              )
            ]
          }),
          field("legacyCreateOrder", ORDER, undefined, {
            args: [
              input("customerId", nonNull(ID)),
              input("skus", nonNull(list(nonNull(STRING))))
            ],
            isDeprecated: true,
            deprecationReason: "Use `createOrder` instead."
          })
        ]
      },
      {
        kind: "OBJECT",
        name: "Subscription",
        fields: [
          field(
            "orderUpdated",
            nonNull(ORDER),
            "Subscribe to status changes of an order.",
            { args: [input("id", nonNull(ID), "The ID of the order.")] }
          )
        ]
      },
      {
        kind: "INTERFACE",
        name: "Node",
        description: "An object with a globally unique ID.",
        fields: [field("id", nonNull(ID))],
        possibleTypes: [CUSTOMER, ORDER]
      },
      {
        kind: "OBJECT",
        name: "Customer",
        description: "A registered customer.",
        interfaces: [NODE],
        fields: [
          field("id", nonNull(ID)),
          field("name", nonNull(STRING), "The customer's full name."),
          field("email", STRING, "The customer's email address.", {
            isDeprecated: true,
            deprecationReason: "Use `contact` instead."
          }),
          field(
            "contact",
            ref("ContactInfo", "OBJECT"),
            "Contact information of the customer."
          ),
          field(
            "orders",
            nonNull(list(nonNull(ORDER))),
            "Orders placed by this customer.",
            { args: ordersArgs }
          )
        ]
      },
      {
        kind: "OBJECT",
        name: "ContactInfo",
        description: "How to reach a customer.",
        fields: [
          field("email", STRING, "The email address."),
          field("phone", STRING, "The phone number, in E.164 format.")
        ]
      },
      {
        kind: "OBJECT",
        name: "Order",
        description: "An order placed by a customer.",
        interfaces: [NODE],
        fields: [
          field("id", nonNull(ID)),
          field("status", nonNull(ORDER_STATUS), "Where the order is in its lifecycle."),
          field("total", nonNull(FLOAT), "The total price, in US dollars."),
          field(
            "items",
            nonNull(list(nonNull(ref("OrderItem", "OBJECT")))),
            "The ordered items."
          ),
          field("customer", nonNull(CUSTOMER), "The customer who placed the order."),
          field(
            "createdAt",
            nonNull(ref("DateTime")),
            "When the order was placed."
          )
        ]
      },
      {
        kind: "OBJECT",
        name: "OrderItem",
        description: "One line of an order.",
        fields: [
          field("sku", nonNull(STRING), "The product's stock keeping unit."),
          field("quantity", nonNull(INT)),
          field("price", nonNull(FLOAT), "The unit price, in US dollars.")
        ]
      },
      {
        kind: "ENUM",
        name: "OrderStatus",
        description: "The lifecycle of an order.",
        enumValues: [
          { name: "PENDING", description: "Waiting for payment." },
          { name: "PAID", description: "Paid, waiting to ship." },
          { name: "SHIPPED", description: "On its way." },
          { name: "CANCELLED", description: "Cancelled before shipping." }
        ]
      },
      {
        kind: "UNION",
        name: "SearchResult",
        description: "A customer or an order.",
        possibleTypes: [CUSTOMER, ORDER]
      },
      {
        kind: "INPUT_OBJECT",
        name: "CreateOrderInput",
        description: "The customer and the items of a new order.",
        inputFields: [
          input("customerId", nonNull(ID), "The ID of the customer."),
          input(
            "items",
            nonNull(list(nonNull(ref("OrderItemInput", "INPUT_OBJECT")))),
            "The items to order."
          ),
          input("note", STRING, "A note for the store.")
        ]
      },
      {
        kind: "INPUT_OBJECT",
        name: "OrderItemInput",
        inputFields: [
          input("sku", nonNull(STRING), "The product's stock keeping unit."),
          input("quantity", nonNull(INT), "How many to order.", "1")
        ]
      },
      scalar("DateTime", "An ISO 8601 date and time, such as `2024-01-01T00:00:00Z`."),
      scalar("ID"),
      scalar("String"),
      scalar("Int"),
      scalar("Float"),
      scalar("Boolean")
    ]
  }
};

/** Where the example store would answer requests. */
export const exampleEndpoint = "https://store.example.com/graphql";
