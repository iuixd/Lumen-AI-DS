// Consumer contract fixtures (P1.03).
//
// scripts/react-consumer-smoke.mjs copies this file into the example app
// outside the repository, where it imports the *installed* @lumen/ui and
// @lumen/patterns. The example's `tsc` type-checks it against the installed
// declarations, and contract-check.mjs server-renders every fixture.
//
// Rules, enforced by contract-check.mjs:
// - A component family needs a fixture here, keyed by its registry id, when
//   it has more than one React export (the fixture must name every one) or
//   when its root export has required props. Any other family renders with
//   no props.
// - Every @lumen/patterns component export needs a fixture in patternFixtures.
// - A fixture key that matches no registry family or pattern export fails.
import type { ReactElement } from "react";
import { useForm } from "react-hook-form";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  AIPanel,
  AIResponseCard,
  Alert,
  AlertDescription,
  AlertTitle,
  AppShell,
  Avatar,
  AvatarFallback,
  AvatarImage,
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  Chart,
  ChartLegendContent,
  ChartStyle,
  ChartTooltipContent,
  CodeBlock,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  Container,
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  EmptyState,
  FileDropOverlay,
  FileUploadProgressList,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Grid,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
  Kbd,
  KbdGroup,
  KPICard,
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarPortal,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
  Modal,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
  PageHeader,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  ScrollArea,
  ScrollBar,
  SegmentedControl,
  SegmentedControlOption,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  ShadcnFormField,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
  SideNav,
  SplitButton,
  Stack,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToastProvider,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@lumen/ui";
import type { ChartConfig, Column, NavSection } from "@lumen/ui";
import {
  AuthForm,
  CrudListPage,
  DashboardPage,
  DataExtractionOnboardingPage,
  EnterpriseLoginPage,
  SettingsPage
} from "@lumen/patterns";

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [{ id: "1", name: "Acme" }];
const columns: Column<Row>[] = [{ key: "name", header: "Name", render: (row) => row.name }];
const nav: NavSection[] = [
  { label: "Workspace", items: [{ label: "Home", href: "/", active: true }] }
];
const chartConfig: ChartConfig = { revenue: { label: "Revenue" } };

function FormFixture() {
  const form = useForm<{ email: string }>({ defaultValues: { email: "" } });
  return (
    <Form {...form}>
      <form>
        <ShadcnFormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormDescription>Work address.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}

/** Keyed by registry component id. */
export const componentFixtures: Record<string, () => ReactElement> = {
  accordion: () => (
    <Accordion type="single" collapsible defaultValue="one">
      <AccordionItem value="one">
        <AccordionTrigger>Section</AccordionTrigger>
        <AccordionContent>Content</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  "ai-panel": () => (
    <AIPanel
      title="Assistant"
      messages={[
        { role: "user", content: "Summarize the account." },
        { role: "assistant", content: "Acme renewed in March." }
      ]}
    />
  ),
  "ai-response-card": () => (
    <AIResponseCard title="Summary" sections={[{ title: "Highlights", bullets: ["Renewed"] }]} />
  ),
  alert: () => (
    <Alert>
      <AlertTitle>Heads up</AlertTitle>
      <AlertDescription>Your trial ends soon.</AlertDescription>
    </Alert>
  ),
  "app-shell": () => (
    <AppShell nav={nav}>
      <p>Page</p>
    </AppShell>
  ),
  avatar: () => (
    <Avatar>
      <AvatarImage src="/avatar.png" alt="Ada Lovelace" />
      <AvatarFallback>AL</AvatarFallback>
    </Avatar>
  ),
  breadcrumb: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Settings</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
  "button-group": () => (
    <ButtonGroup>
      <ButtonGroupText>Sort</ButtonGroupText>
      <ButtonGroupSeparator />
      <Button variant="outline">Name</Button>
    </ButtonGroup>
  ),
  card: () => (
    <Card>
      <CardHeader>
        <CardTitle>Title</CardTitle>
        <CardDescription>Description</CardDescription>
      </CardHeader>
      <CardContent>Content</CardContent>
      <CardFooter>Footer</CardFooter>
    </Card>
  ),
  carousel: () => (
    <Carousel>
      <CarouselContent>
        <CarouselItem>Slide</CarouselItem>
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  ),
  chart: () => (
    <>
      <ChartStyle id="contract-chart" config={chartConfig} />
      <Chart config={chartConfig}>
        <div>
          <ChartTooltipContent />
          <ChartLegendContent />
        </div>
      </Chart>
    </>
  ),
  collapsible: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>Toggle</CollapsibleTrigger>
      <CollapsibleContent>Content</CollapsibleContent>
    </Collapsible>
  ),
  command: () => (
    <>
      <Command label="Commands">
        <CommandInput placeholder="Search" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Actions">
            <CommandItem>
              New file
              <CommandShortcut>⌘N</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
        </CommandList>
      </Command>
      <CommandDialog>
        <CommandInput placeholder="Search" />
      </CommandDialog>
    </>
  ),
  "context-menu": () => (
    <ContextMenu>
      <ContextMenuTrigger>Right-click</ContextMenuTrigger>
      <ContextMenuPortal>
        <ContextMenuContent>
          <ContextMenuLabel>Edit</ContextMenuLabel>
          <ContextMenuGroup>
            <ContextMenuItem>
              Copy
              <ContextMenuShortcut>⌘C</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuCheckboxItem checked>Show grid</ContextMenuCheckboxItem>
          </ContextMenuGroup>
          <ContextMenuSeparator />
          <ContextMenuRadioGroup value="a">
            <ContextMenuRadioItem value="a">Option A</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
          <ContextMenuSub>
            <ContextMenuSubTrigger>More</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>Archive</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenuPortal>
    </ContextMenu>
  ),
  "code-block": () => <CodeBlock code="const answer = 42;" />,
  container: () => <Container>Content</Container>,
  "data-table": () => <DataTable columns={columns} data={rows} rowKey={(row) => row.id} />,
  dialog: () => (
    <Dialog>
      <DialogTrigger>Open</DialogTrigger>
      <DialogPortal>
        <DialogOverlay />
      </DialogPortal>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  drawer: () => (
    <Drawer>
      <DrawerTrigger>Open</DrawerTrigger>
      <DrawerPortal>
        <DrawerOverlay />
      </DrawerPortal>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Title</DrawerTitle>
          <DrawerDescription>Description</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <DrawerClose>Close</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
  "dropdown-menu": () => (
    <DropdownMenu>
      <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent>
          <DropdownMenuLabel>Account</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem>
              Profile
              <DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuCheckboxItem checked>Notifications</DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup value="a">
            <DropdownMenuRadioItem value="a">Option A</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Archive</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenu>
  ),
  "empty-state": () => <EmptyState title="No accounts yet" />,
  "file-drop-overlay": () => <FileDropOverlay visible={false} />,
  "file-upload-progress-list": () => (
    <FileUploadProgressList
      files={[
        { id: "1", name: "report.pdf", sizeLabel: "100kb", status: "uploading", progress: 40 }
      ]}
    />
  ),
  form: () => <FormFixture />,
  "form-field": () => (
    <FormField label="Name" htmlFor="contract-name">
      <Input id="contract-name" />
    </FormField>
  ),
  grid: () => <Grid>Content</Grid>,
  "hover-card": () => (
    <HoverCard>
      <HoverCardTrigger>Hover</HoverCardTrigger>
      <HoverCardContent>Details</HoverCardContent>
    </HoverCard>
  ),
  icon: () => <Icon name="home" />,
  "icon-button": () => <IconButton icon={<Icon name="search" />} aria-label="Search" />,
  "input-group": () => (
    <>
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Domain" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton>Go</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupTextarea aria-label="Message" />
      </InputGroup>
    </>
  ),
  "input-otp": () => (
    <InputOTP maxLength={2}>
      <InputOTPGroup>
        <InputOTPSlot index={0} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={1} />
      </InputOTPGroup>
    </InputOTP>
  ),
  item: () => (
    <ItemGroup>
      <Item>
        <ItemHeader>Header</ItemHeader>
        <ItemMedia>•</ItemMedia>
        <ItemContent>
          <ItemTitle>Title</ItemTitle>
          <ItemDescription>Description</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm">Open</Button>
        </ItemActions>
        <ItemFooter>Footer</ItemFooter>
      </Item>
      <ItemSeparator />
    </ItemGroup>
  ),
  "kpi-card": () => <KPICard label="Revenue" value="$1.2M" />,
  kbd: () => (
    <KbdGroup>
      <Kbd>⌘</Kbd>
      <Kbd>K</Kbd>
    </KbdGroup>
  ),
  menubar: () => (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarPortal>
          <MenubarContent>
            <MenubarLabel>File</MenubarLabel>
            <MenubarGroup>
              <MenubarItem>
                New
                <MenubarShortcut>⌘N</MenubarShortcut>
              </MenubarItem>
              <MenubarCheckboxItem checked>Autosave</MenubarCheckboxItem>
            </MenubarGroup>
            <MenubarSeparator />
            <MenubarRadioGroup value="a">
              <MenubarRadioItem value="a">Option A</MenubarRadioItem>
            </MenubarRadioGroup>
            <MenubarSub>
              <MenubarSubTrigger>Share</MenubarSubTrigger>
              <MenubarSubContent>
                <MenubarItem>Email</MenubarItem>
              </MenubarSubContent>
            </MenubarSub>
          </MenubarContent>
        </MenubarPortal>
      </MenubarMenu>
    </Menubar>
  ),
  modal: () => <Modal open={false} onOpenChange={() => {}} title="Confirm" />,
  "navigation-menu": () => (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="/ui">UI</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuIndicator />
      </NavigationMenuList>
      <NavigationMenuViewport />
    </NavigationMenu>
  ),
  "page-header": () => <PageHeader title="Accounts" />,
  pagination: () => (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#" />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#" isActive>
            1
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#" />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  popover: () => (
    <Popover>
      <PopoverAnchor />
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent>Content</PopoverContent>
    </Popover>
  ),
  "radio-group": () => (
    <RadioGroup defaultValue="a" aria-label="Plan">
      <RadioGroupItem value="a" aria-label="Plan A" />
    </RadioGroup>
  ),
  resizable: () => (
    <ResizablePanelGroup direction="horizontal">
      <ResizablePanel defaultSize={50}>One</ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize={50}>Two</ResizablePanel>
    </ResizablePanelGroup>
  ),
  "scroll-area": () => (
    <ScrollArea>
      Content
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  ),
  "segmented-control": () => (
    <SegmentedControl aria-label="View" defaultValue="list">
      <SegmentedControlOption value="list">List</SegmentedControlOption>
      <SegmentedControlOption value="grid">Grid</SegmentedControlOption>
    </SegmentedControl>
  ),
  select: () => (
    <Select defaultValue="a">
      <SelectTrigger aria-label="Option">
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectContent>
        <SelectScrollUpButton />
        <SelectGroup>
          <SelectLabel>Options</SelectLabel>
          <SelectItem value="a">Option A</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectScrollDownButton />
      </SelectContent>
    </Select>
  ),
  sheet: () => (
    <Sheet>
      <SheetTrigger>Open</SheetTrigger>
      <SheetPortal>
        <SheetOverlay />
      </SheetPortal>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Title</SheetTitle>
          <SheetDescription>Description</SheetDescription>
        </SheetHeader>
        <SheetFooter>
          <SheetClose>Close</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
  "side-nav": () => <SideNav nav={nav} expanded />,
  "split-button": () => <SplitButton dropdownLabel="More export formats">Export</SplitButton>,
  stack: () => <Stack>Content</Stack>,
  table: () => (
    <Table>
      <TableCaption>Accounts</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Acme</TableCell>
        </TableRow>
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell>1 account</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
  tabs: () => (
    <Tabs defaultValue="one">
      <TabsList>
        <TabsTrigger value="one">One</TabsTrigger>
      </TabsList>
      <TabsContent value="one">Content</TabsContent>
    </Tabs>
  ),
  "toggle-group": () => (
    <ToggleGroup type="single" defaultValue="bold" aria-label="Format">
      <ToggleGroupItem value="bold" aria-label="Bold">
        B
      </ToggleGroupItem>
    </ToggleGroup>
  ),
  toast: () => (
    <ToastProvider>
      <p>Page</p>
    </ToastProvider>
  ),
  tooltip: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>Hover</TooltipTrigger>
        <TooltipContent>Tip</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
};

/** Keyed by @lumen/patterns export name. */
export const patternFixtures: Record<string, () => ReactElement> = {
  AuthForm: () => <AuthForm mode="sign-in" />,
  CrudListPage: () => (
    <CrudListPage
      title="Accounts"
      columns={columns}
      data={rows}
      rowKey={(row) => row.id}
      page={1}
      pageCount={1}
      onPageChange={() => {}}
    />
  ),
  DashboardPage: () => (
    <DashboardPage title="Overview" metrics={[{ label: "Revenue", value: "$1.2M" }]} />
  ),
  DataExtractionOnboardingPage: () => <DataExtractionOnboardingPage />,
  EnterpriseLoginPage: () => <EnterpriseLoginPage />,
  SettingsPage: () => (
    <SettingsPage
      title="Settings"
      sections={[{ id: "profile", label: "Profile", content: "Profile" }]}
    />
  )
};
